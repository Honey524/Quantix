import json
import logging
import re
from pathlib import Path
from typing import Dict, List, Any


logger = logging.getLogger(__name__)


class SectionClassifier:
    """
    Production-grade Annual Report Section Classifier.

    Detects:
    - MD&A
    - Risk Factors
    - Financial Statements
    - Notes to Accounts
    - Shareholding
    - Governance
    - Segment Reporting
    - Related Party Transactions
    - Capex / Expansion
    """

    SECTION_PATTERNS = {
        "mdna": [
            r"management discussion",
            r"management discussion and analysis",
            r"md&a",
            r"business overview",
            r"operational overview",
        ],

        "financial_statements": [
            r"balance sheet",
            r"statement of profit and loss",
            r"cash flow statement",
            r"financial statements",
            r"income statement",
        ],

        "notes_to_accounts": [
            r"notes to accounts",
            r"notes forming part",
            r"significant accounting policies",
            r"notes to financial statements",
        ],

        "risk_factors": [
            r"risk factors",
            r"business risks",
            r"key risks",
            r"threats",
            r"uncertainties",
        ],

        "corporate_governance": [
            r"corporate governance",
            r"board of directors",
            r"management team",
            r"governance report",
            r"board committees",
        ],

        "shareholding_pattern": [
            r"shareholding pattern",
            r"promoter holding",
            r"institutional investors",
            r"public shareholding",
            r"shareholders",
        ],

        "related_party_transactions": [
            r"related party transactions",
            r"related parties",
            r"transactions with related parties",
        ],

        "segment_reporting": [
            r"segment reporting",
            r"business segments",
            r"segment performance",
            r"operating segments",
        ],

        "capex_expansion": [
            r"capital expenditure",
            r"capex",
            r"capacity expansion",
            r"future expansion",
            r"new projects",
            r"manufacturing capacity",
        ],

        "auditor_report": [
            r"independent auditor",
            r"auditor.?s report",
            r"qualified opinion",
            r"statutory auditor",
        ],
    }

    def __init__(
        self,
        output_dir: str = "data/parsed_reports",
    ) -> None:

        self.output_dir = Path(output_dir)

        self.output_dir.mkdir(parents=True, exist_ok=True)

    # =========================================================
    # MAIN CLASSIFICATION
    # =========================================================

    def classify_sections(
        self,
        parsed_pdf_data: Dict[str, Any],
        save_output: bool = True,
    ) -> Dict[str, Any]:

        logger.info("Starting section classification")

        pages = parsed_pdf_data.get("pages", [])

        classified_sections = {}

        for section_name in list(self.SECTION_PATTERNS.keys()) + ["general"]:

            classified_sections[section_name] = {
                "pages": [],
                "content": [],
            }

        # -----------------------------------------------------
        # PAGE-WISE DETECTION
        # -----------------------------------------------------

        for page in pages:

            page_number = page.get("page_number")

            text = page.get("text", "")

            if not text.strip():
                continue

            detected_sections = self.detect_sections(text)

            if not detected_sections:
                detected_sections = ["general"]

            for section in detected_sections:

                classified_sections[section]["pages"].append(
                    page_number
                )

                classified_sections[section]["content"].append(
                    {
                        "page_number": page_number,
                        "text": text,
                        "char_count": len(text),
                    }
                )

        # -----------------------------------------------------
        # CLEAN DUPLICATE PAGE NUMBERS
        # -----------------------------------------------------

        for section_name, data in classified_sections.items():

            data["pages"] = sorted(
                list(set(data["pages"]))
            )

        result = {
            "company_name": parsed_pdf_data.get("company_name"),
            "year": parsed_pdf_data.get("year"),
            "file_name": parsed_pdf_data.get("file_name"),
            "sections": classified_sections,
        }

        # -----------------------------------------------------
        # SAVE OUTPUT
        # -----------------------------------------------------

        if save_output:

            file_name = parsed_pdf_data.get("file_name") or "unknown_file.pdf"
            output_name = (
                Path(str(file_name)).stem
            )

            self.save_classification(
                result,
                output_name,
            )

        logger.info("Section classification completed")

        return result

    # =========================================================
    # DETECT SECTION
    # =========================================================

    def detect_sections(
        self,
        text: str,
    ) -> List[str]:

        detected_sections = []

        cleaned_text = text.lower()

        for section_name, patterns in self.SECTION_PATTERNS.items():

            for pattern in patterns:

                if re.search(
                    pattern,
                    cleaned_text,
                    re.IGNORECASE,
                ):

                    detected_sections.append(section_name)

                    break

        return detected_sections

    # =========================================================
    # GET SPECIFIC SECTION
    # =========================================================

    def get_section_text(
        self,
        classified_data: Dict[str, Any],
        section_name: str,
    ) -> str:

        sections = classified_data.get("sections", {})

        section_data = sections.get(section_name)

        if not section_data:
            return ""

        texts = []

        for item in section_data.get("content", []):

            texts.append(item["text"])

        return "\n\n".join(texts)

    # =========================================================
    # EXTRACT SECTION SUMMARY
    # =========================================================

    def generate_section_summary(
        self,
        classified_data: Dict[str, Any],
    ) -> Dict[str, Any]:

        sections = classified_data.get("sections", {})

        summary = {}

        for section_name, section_data in sections.items():

            summary[section_name] = {
                "total_pages": len(section_data["pages"]),
                "page_numbers": section_data["pages"],
                "detected": bool(section_data["pages"]),
            }

        return summary

    # =========================================================
    # FIND IMPORTANT PAGES
    # =========================================================

    def find_important_pages(
        self,
        classified_data: Dict[str, Any],
    ) -> List[Dict[str, Any]]:

        important_pages = []

        sections = classified_data.get("sections", {})

        for section_name, section_data in sections.items():

            for page_number in section_data["pages"]:

                important_pages.append(
                    {
                        "section": section_name,
                        "page_number": page_number,
                    }
                )

        important_pages = sorted(
            important_pages,
            key=lambda x: x["page_number"]
        )

        return important_pages

    # =========================================================
    # SAVE CLASSIFICATION
    # =========================================================

    def save_classification(
        self,
        classified_data: Dict[str, Any],
        output_name: str,
    ) -> str:

        output_file = (
            self.output_dir /
            f"{output_name}_sections.json"
        )

        try:

            with open(
                output_file,
                "w",
                encoding="utf-8",
            ) as file_obj:

                json.dump(
                    classified_data,
                    file_obj,
                    indent=4,
                    ensure_ascii=False,
                )

            logger.info(
                f"Saved classification: {output_file}"
            )

            return str(output_file.resolve())

        except Exception as e:

            logger.exception(
                "Failed saving classification"
            )

            raise RuntimeError(str(e))

    # =========================================================
    # SECTION STATISTICS
    # =========================================================

    def generate_statistics(
        self,
        classified_data: Dict[str, Any],
    ) -> Dict[str, Any]:

        stats = {}

        sections = classified_data.get("sections", {})

        total_detected_sections = 0

        for section_name, data in sections.items():

            detected = len(data["pages"]) > 0

            if detected:
                total_detected_sections += 1

            stats[section_name] = {
                "detected": detected,
                "pages": len(data["pages"]),
            }

        stats["total_sections_detected"] = (
            total_detected_sections
        )

        return stats


# =============================================================
# TESTING
# =============================================================

if __name__ == "__main__":

    logging.basicConfig(level=logging.INFO)

    classifier = SectionClassifier()

    sample_file = (
        "data/parsed_reports/raw_text/sample_report.json"
    )

    if Path(sample_file).exists():

        with open(
            sample_file,
            "r",
            encoding="utf-8",
        ) as file_obj:

            parsed_data = json.load(file_obj)

        classified = classifier.classify_sections(
            parsed_data
        )

        print(
            json.dumps(
                classifier.generate_statistics(
                    classified
                ),
                indent=4,
            )
        )

    else:
        print(f"Sample file not found: {sample_file}")