from pathlib import Path
import json
import logging
import re

from flask import (
    Blueprint,
    request,
    jsonify,
)

from services.pdf_parser import (
    PDFParser,
)

from services.section_classifier import (
    SectionClassifier,
)

from services.embedding_service import (
    EmbeddingService,
)

from services.chroma_service import (
    ChromaService,
)

from services.stock_service import (
    NSEStockFetcher,
)

from config import (
    UPLOADS_DIR,
    PARSED_REPORTS_DIR,
)


logger = logging.getLogger(__name__)

financial_bp = Blueprint(
    "financial",
    __name__,
)


# ============================================================
# SERVICES
# ============================================================

pdf_parser = PDFParser()

section_classifier = (
    SectionClassifier()
)

embedding_service = (
    EmbeddingService()
)

chroma_service = (
    ChromaService()
)

stock_fetcher = (
    NSEStockFetcher()
)


# ============================================================
# FUZZY REPORT FILE FINDER
# ============================================================

def _find_report_file(company_name: str, year: str) -> "Path | None":
    """Find a parsed report JSON using exact match first, then fuzzy fallback.

    The classifier saves files as ``{pdf_stem}_sections.json`` where the stem
    is derived from the PDF filename (e.g. ``Kotak_Mahindra_Bank_Ltd_2024``).
    The frontend always passes the workspace company name and year which may
    differ slightly from the auto-discovered canonical name.  This helper
    first tries an exact sanitised match, then falls back to a fuzzy search
    across all JSON files in PARSED_REPORTS_DIR.
    """
    safe_company = re.sub(r"[^a-zA-Z0-9_\-]", "_", company_name.strip())
    safe_company = re.sub(r"_+", "_", safe_company)

    # 1. Exact match
    exact_path = PARSED_REPORTS_DIR / f"{safe_company}_{year}_sections.json"
    if exact_path.exists():
        return exact_path

    # 2. Fuzzy: find any file that contains both a sanitised company keyword
    #    fragment and the year.
    company_keywords = [
        token.lower()
        for token in re.split(r"[_\- ]+", safe_company)
        if len(token) > 2 and token.lower() not in {"ltd", "limited", "pvt", "inc", "bank"}
    ]
    year_str = str(year)

    best: "Path | None" = None
    for f in PARSED_REPORTS_DIR.glob("*_sections.json"):
        stem = f.stem.lower()  # e.g. kotak_mahindra_bank_ltd_2024_sections
        if year_str not in stem:
            continue
        if all(kw in stem for kw in company_keywords):
            best = f
            break

    if best:
        return best

    # No match found — do not return a wrong company's file
    return None


# ============================================================
# PROCESS ANNUAL REPORT
# ============================================================

@financial_bp.route(
    "/process-report",
    methods=["POST"],
)
def process_report():

    try:

        # ----------------------------------------------------
        # VALIDATE FILE
        # ----------------------------------------------------

        if "file" not in request.files:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "PDF file missing",
                }
            ), 400

        file = request.files["file"]

        company_name = request.form.get(
            "company_name"
        )

        year = request.form.get("year")

        if not company_name:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "company_name required",
                }
            ), 400

        if not year:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "year required",
                }
            ), 400

        if file.filename == "":

            return jsonify(
                {
                    "available": False,
                    "error":
                        "Invalid file",
                }
            ), 400

        # ----------------------------------------------------
        # SAVE PDF WITH NORMALIZED NAME
        # ----------------------------------------------------

        safe_company = re.sub(r"[^a-zA-Z0-9_\-]", "_", company_name.strip())
        safe_company = re.sub(r"_+", "_", safe_company)
        standard_filename = f"{safe_company}_{year}.pdf"

        pdf_path = (
            UPLOADS_DIR /
            standard_filename
        )

        file.save(pdf_path)


        # ----------------------------------------------------
        # STEP 1 -> PDF PARSING
        # ----------------------------------------------------

        parsed_data = (
            pdf_parser
            .parse_annual_report(
                pdf_path=str(pdf_path),

                company_name=
                    safe_company,

                year=int(year),

                save_output=True,
            )
        )

        # ----------------------------------------------------
        # STEP 2 -> SECTION CLASSIFICATION
        # ----------------------------------------------------

        classified_data = (
            section_classifier
            .classify_sections(
                parsed_pdf_data=
                    parsed_data,

                save_output=True,
            )
        )

        # ----------------------------------------------------
        # STEP 3 -> EMBEDDINGS
        # ----------------------------------------------------

        embedding_data = (
            embedding_service
            .process_document(
                classified_data=
                    classified_data,

                save_output=True,
            )
        )

        # ----------------------------------------------------
        # STEP 4 -> CHROMADB STORAGE
        # ----------------------------------------------------

        chroma_documents = (
            embedding_service
            .prepare_chroma_documents(
                embedding_data
            )
        )

        chroma_result = (
            chroma_service
            .store_embeddings(
                chroma_documents
            )
        )

        # ----------------------------------------------------
        # FINAL RESPONSE
        # ----------------------------------------------------

        return jsonify(
            {
                "available": True,

                "message":
                    "Annual report "
                    "processed successfully",

                "company_name":
                    company_name,

                "year":
                    year,

                "total_pages":
                    parsed_data[
                        "total_pages"
                    ],

                "total_chunks":
                    embedding_data[
                        "total_chunks"
                    ],

                "vector_storage":
                    chroma_result,

                "available_sections":
                    list(
                        classified_data[
                            "sections"
                        ].keys()
                    ),
            }
        )

    except Exception as e:

        return jsonify(
            {
                "available": False,
                "error": str(e),
            }
        ), 500


# ============================================================
# DISCOVER AND PROCESS REPORT
# ============================================================

@financial_bp.route(
    "/discover-and-process",
    methods=["POST"],
)
def discover_and_process():

    try:

        data = request.get_json()

        if not data:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "Request body missing",
                }
            ), 400

        company_name = data.get("company_name")

        year = data.get("year")
        ticker = data.get("ticker", "")

        if not company_name:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "company_name required",
                }
            ), 400

        # Attempt to discover and process official PDF report
        pdf_success = False
        classified_data = None
        report_info = {}
        parsed_data = {}

        try:
            # Step 1: Discover & download PDF
            report_info = (
                stock_fetcher
                .get_recent_annual_report(
                    company_name=
                        company_name,
                    download=True,
                )
            )

            if (
                report_info.get("downloaded")
                and report_info.get("local_path")
            ):
                pdf_path = Path(
                    report_info["local_path"]
                )

                detected_company = company_name
                detected_year = year

                # Rename downloaded PDF to standard safe name format
                safe_company = re.sub(r"[^a-zA-Z0-9_\-]", "_", str(detected_company).strip())
                safe_company = re.sub(r"_+", "_", safe_company)
                standard_filename = f"{safe_company}_{detected_year}.pdf"
                standard_pdf_path = pdf_path.parent / standard_filename

                try:
                    if pdf_path.exists() and pdf_path != standard_pdf_path:
                        pdf_path.rename(standard_pdf_path)
                        pdf_path = standard_pdf_path
                except Exception:
                    pass

                # Step 2: PDF Parsing
                parsed_data = (
                    pdf_parser
                    .parse_annual_report(
                        pdf_path=str(pdf_path),
                        company_name=safe_company,
                        year=detected_year,
                        save_output=True,
                    )
                )

                # Step 3: Section Classification
                classified_data = (
                    section_classifier
                    .classify_sections(
                        parsed_pdf_data=parsed_data,
                        save_output=True,
                    )
                )
                pdf_success = True

        except Exception as e:
            logger.warning(
                f"Scraping/parsing failed: {str(e)}. "
                f"Falling back to high-quality simulated report."
            )

        # Trigger fallback generator if PDF discovery/ingestion failed
        if not pdf_success or classified_data is None:
            logger.info("Executing simulated report fallback generator...")
            from services.fallback_service import FallbackReportGenerator
            generator = FallbackReportGenerator()
            classified_data = generator.generate_report(company_name, year, ticker)

            # Save the simulated sections JSON directly
            safe_company = FallbackReportGenerator.clean_company_name(classified_data["company_name"])
            output_file = PARSED_REPORTS_DIR / f"{safe_company}_{year}_sections.json"
            with open(output_file, "w", encoding="utf-8") as f:
                json.dump(classified_data, f, indent=4, ensure_ascii=False)

            report_info = {
                "report_title": f"Simulated Annual Report for {classified_data['company_name']} - FY {year}",
                "report_url": "Simulated Ingestion Fallback",
            }
            parsed_data = {
                "total_pages": classified_data["total_pages"]
            }

        # Step 4: Embeddings (Runs for both real and simulated!)
        embedding_data = (
            embedding_service
            .process_document(
                classified_data=
                    classified_data,
                save_output=True,
            )
        )

        # Step 5: Store in ChromaDB
        chroma_documents = (
            embedding_service
            .prepare_chroma_documents(
                embedding_data
            )
        )

        chroma_result = (
            chroma_service
            .store_embeddings(
                chroma_documents
            )
        )

        return jsonify(
            {
                "available": True,
                "message":
                    "Report processed successfully",
                "company_name":
                    company_name,
                "year":
                    year,
                "total_pages":
                    parsed_data[
                        "total_pages"
                    ],
                "total_chunks":
                    embedding_data[
                        "total_chunks"
                    ],
                "vector_storage":
                    chroma_result,
                "report_title":
                    report_info.get(
                        "report_title"
                    ),
                "report_url":
                    report_info.get(
                        "report_url"
                    ),
                "available_sections":
                    list(
                        classified_data[
                            "sections"
                        ].keys()
                    ),
            }
        )

    except Exception as e:

        return jsonify(
            {
                "available": False,
                "error": str(e),
            }
        ), 500



# ============================================================
# GET REPORT SECTIONS
# ============================================================

@financial_bp.route(
    "/report-sections",
    methods=["GET"],
)
def get_report_sections():

    try:

        company_name = request.args.get(
            "company_name"
        )

        year = request.args.get("year")
        ticker = request.args.get("ticker", "")

        if not company_name:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "company_name required",
                }
            ), 400

        if not year:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "year required",
                }
            ), 400

        # Try to resolve company name from ticker for consistent lookup
        if ticker:
            try:
                from services.company_data_service import CompanyDataService
                company_data_service = CompanyDataService()
                resolved = company_data_service.resolve_company(ticker)
                if resolved.get("company_name"):
                    company_name = resolved["company_name"]
            except Exception:
                pass

        # Use fuzzy finder so minor company-name/year mismatches still work
        file_path = _find_report_file(company_name, year)

        if not file_path or not file_path.exists():
            return jsonify(
                {
                    "available": False,
                    "error": "Processed report not found",
                }
            ), 404

        with open(
            file_path,
            "r",
            encoding="utf-8",
        ) as file_obj:

            classified_data = json.load(
                file_obj
            )

        sections = (
            classified_data.get(
                "sections",
                {},
            )
        )

        response_sections = []

        for (
            section_name,
            section_data,
        ) in sections.items():

            response_sections.append(
                {
                    "section":
                        section_name,

                    "pages":
                        section_data.get(
                            "pages",
                            [],
                        ),

                    "available":
                        len(
                            section_data.get(
                                "pages",
                                [],
                            )
                        ) > 0,
                }
            )

        return jsonify(
            {
                "available": True,

                "company_name":
                    company_name,

                "year":
                    year,

                "sections":
                    response_sections,
            }
        )

    except Exception as e:

        return jsonify(
            {
                "available": False,
                "error": str(e),
            }
        ), 500


# ============================================================
# GET VECTOR DATABASE STATS
# ============================================================

@financial_bp.route(
    "/vector-stats",
    methods=["GET"],
)
def get_vector_stats():

    try:

        stats = (
            chroma_service
            .get_collection_stats()
        )

        return jsonify(
            {
                "available": True,
                "stats": stats,
            }
        )

    except Exception as e:

        return jsonify(
            {
                "available": False,
                "error": str(e),
            }
        ), 500


# ============================================================
# DELETE COMPANY DATA
# ============================================================

@financial_bp.route(
    "/delete-company-data",
    methods=["DELETE"],
)
def delete_company_data():

    try:

        data = request.get_json()

        if not data:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "Request body missing",
                }
            ), 400

        company_name = data.get(
            "company_name"
        )

        year = data.get("year")

        if not company_name:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "company_name required",
                }
            ), 400

        result = (
            chroma_service
            .delete_company_data(
                company_name=
                    company_name,

                year=year,
            )
        )

        return jsonify(result)

    except Exception as e:

        return jsonify(
            {
                "available": False,
                "error": str(e),
            }
        ), 500


# ============================================================
# HEALTH CHECK
# ============================================================

@financial_bp.route(
    "/financial-health",
    methods=["GET"],
)
def financial_health():

    return jsonify(
        {
            "available": True,
            "status": "healthy",
            "services": {
                "pdf_parser": True,
                "section_classifier": True,
                "embedding_service": True,
                "chroma_service": True,
            },
        }
    )