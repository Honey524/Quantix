from pathlib import Path
import json
import re

from flask import Blueprint, request, jsonify

from config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    PARSED_REPORTS_DIR,
    AI_OUTPUTS_DIR,
)

from services.ai_analyzer import AIAnalyzer


ai_bp = Blueprint("ai", __name__)


# ============================================================
# AI ANALYZER INSTANCE
# ============================================================

ai_analyzer = AIAnalyzer(
    api_key=GEMINI_API_KEY,
    model_name=GEMINI_MODEL,
    output_dir=str(AI_OUTPUTS_DIR),
)

# ============================================================
# FUZZY REPORT FILE FINDER (mirrors financial_routes)
# ============================================================

def _find_report_file(company_name: str, year: str):
    safe_company = re.sub(r"[^a-zA-Z0-9_\-]", "_", company_name.strip())
    safe_company = re.sub(r"_+", "_", safe_company)

    # 1. Exact match
    exact_path = PARSED_REPORTS_DIR / f"{safe_company}_{year}_sections.json"
    if exact_path.exists():
        return exact_path

    # 2. Fuzzy: keyword + year match
    company_keywords = [
        token.lower()
        for token in re.split(r"[_\- ]+", safe_company)
        if len(token) > 2 and token.lower() not in {"ltd", "limited", "pvt", "inc", "bank"}
    ]
    year_str = str(year)

    for f in PARSED_REPORTS_DIR.glob("*_sections.json"):
        stem = f.stem.lower()
        if year_str not in stem:
            continue
        if all(kw in stem for kw in company_keywords):
            return f

    # No match found — do not return a wrong company's file
    return None


# ============================================================
# GET AVAILABLE SECTIONS
# ============================================================

@ai_bp.route(
    "/available-sections",
    methods=["GET"],
)
def get_available_sections():

    return jsonify(
        {
            "available": True,

            "sections":
                ai_analyzer
                .get_available_sections()
        }
    )


# ============================================================
# ANALYZE SELECTED SECTION
# ============================================================

@ai_bp.route(
    "/analyze-section",
    methods=["POST"],
)
def analyze_section():

    try:

        data = request.get_json()

        # ----------------------------------------------------
        # VALIDATION
        # ----------------------------------------------------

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

        section = data.get("section")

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

        if not section:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "section required",
                }
            ), 400

        ticker = data.get("ticker")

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

        parsed_report_path = _find_report_file(company_name, year)

        if not parsed_report_path or not parsed_report_path.exists():

            return jsonify(
                {
                    "available": False,

                    "error":
                        "Parsed report "
                        "not found. Please run "
                        "Discover & Process first.",
                }
            ), 404

        # ----------------------------------------------------
        # LOAD JSON
        # ----------------------------------------------------

        with open(
            parsed_report_path,
            "r",
            encoding="utf-8",
        ) as file_obj:

            classified_data = json.load(
                file_obj
            )

        # ----------------------------------------------------
        # RUN AI ANALYSIS
        # ----------------------------------------------------

        result = (
            ai_analyzer.analyze_section(
                classified_data=
                    classified_data,

                section_name=
                    section,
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