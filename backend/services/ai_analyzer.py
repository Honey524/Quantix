import json
import logging
from pathlib import Path
from typing import Dict, Any

import google.generativeai as genai


logger = logging.getLogger(__name__)


class AIAnalyzer:
    """
    Production-grade AI Financial Section Analyzer

    Features:
    - Section-wise AI analysis
    - Gemini-powered reasoning
    - Financial insights
    - Risk analysis
    - Governance analysis
    - Investment insights
    """

    AVAILABLE_SECTIONS = [
        "mdna",
        "financial_statements",
        "notes_to_accounts",
        "risk_factors",
        "corporate_governance",
        "shareholding_pattern",
        "related_party_transactions",
        "segment_reporting",
        "capex_expansion",
        "auditor_report",
    ]

    SECTION_TITLES = {
        "mdna":
            "Management Discussion & Analysis",

        "financial_statements":
            "Financial Statements",

        "notes_to_accounts":
            "Notes to Accounts",

        "risk_factors":
            "Risk Factors",

        "corporate_governance":
            "Corporate Governance",

        "shareholding_pattern":
            "Shareholding Pattern",

        "related_party_transactions":
            "Related Party Transactions",

        "segment_reporting":
            "Segment Reporting",
            
        "capex_expansion":
            "Capital Expenditure & Expansion",
            
        "auditor_report":
            "Auditor's Report",
    }

    def __init__(
        self,
        api_key: str,
        model_name: str = "gemini-2.5-flash",
        output_dir: str = "data/ai_outputs",
    ) -> None:

        genai.configure(api_key=api_key)

        self.model = genai.GenerativeModel(
            model_name
        )

        self.output_dir = Path(output_dir)

        self.output_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

    # =========================================================
    # MAIN SECTION ANALYSIS
    # =========================================================

    def analyze_section(
        self,
        classified_data: Dict[str, Any],
        section_name: str,
        save_output: bool = True,
    ) -> Dict[str, Any]:

        logger.info(
            f"Analyzing section: {section_name}"
        )

        # -----------------------------------------------------
        # VALIDATION
        # -----------------------------------------------------

        if section_name not in self.AVAILABLE_SECTIONS:

            return {
                "available": False,
                "error":
                    f"Invalid section: "
                    f"{section_name}",
            }

        company_name = classified_data.get(
            "company_name"
        )

        year = classified_data.get("year")

        sections = classified_data.get(
            "sections",
            {},
        )

        # -----------------------------------------------------
        # EXTRACT SECTION TEXT
        # -----------------------------------------------------

        section_data = sections.get(
            section_name,
            {},
        )

        section_text = self.extract_section_text(
            section_data
        )

        pages = section_data.get(
            "pages",
            [],
        )

        if not section_text.strip():

            return {
                "available": False,
                "section": section_name,
                "message":
                    "Section content not found",
            }

        # -----------------------------------------------------
        # BUILD PROMPT
        # -----------------------------------------------------

        prompt = self.build_prompt(
            section_name=section_name,
            section_text=section_text,
        )

        # -----------------------------------------------------
        # GEMINI ANALYSIS
        # -----------------------------------------------------

        ai_response = self.generate_response(
            prompt
        )

        result = {
            "available": True,

            "company_name":
                company_name,

            "year":
                year,

            "section":
                section_name,

            "section_title":
                self.SECTION_TITLES.get(
                    section_name
                ),

            "pages_used":
                pages,

            "analysis":
                ai_response,
        }

        # -----------------------------------------------------
        # SAVE OUTPUT
        # -----------------------------------------------------

        if save_output:

            output_name = (
                f"{company_name}_"
                f"{year}_"
                f"{section_name}"
            )

            self.save_analysis(
                result,
                output_name,
            )

        logger.info(
            f"Completed analysis: "
            f"{section_name}"
        )

        return result

    # =========================================================
    # BUILD SECTION PROMPT
    # =========================================================

    def build_prompt(
        self,
        section_name: str,
        section_text: str,
    ) -> str:

        section_text = section_text[:18000]

        prompts = {

            # -------------------------------------------------
            # MD&A
            # -------------------------------------------------

            "mdna": f"""
You are a professional equity research analyst.

Analyze this Management Discussion &
Analysis section.

Focus on:

1. Future growth strategy
2. Expansion plans
3. Capex plans
4. New product launches
5. Market opportunities
6. Demand outlook
7. Management confidence
8. Operational efficiency
9. Key business challenges

Also provide:

- Overall management sentiment
- Long-term outlook
- Key positives
- Key concerns

MD&A Content:
{section_text}
""",

            # -------------------------------------------------
            # FINANCIAL STATEMENTS
            # -------------------------------------------------

            "financial_statements": f"""
You are an expert financial analyst.

Analyze these Financial Statements.

Focus on:

1. Revenue growth
2. Profitability trend
3. Margin analysis
4. Debt levels
5. Cash flow quality
6. Liquidity position
7. Financial stability
8. Earnings quality
9. Financial red flags

Also provide:

- Financial health score (0-100)
- Bullish/Bearish outlook

Financial Statements:
{section_text}
""",

            # -------------------------------------------------
            # NOTES TO ACCOUNTS
            # -------------------------------------------------

            "notes_to_accounts": f"""
You are a forensic accounting expert.

Analyze these Notes to Accounts.

Identify:

1. Accounting risks
2. Aggressive accounting practices
3. Contingent liabilities
4. Hidden financial concerns
5. Audit observations
6. Unusual accounting treatments
7. Significant disclosures
8. Financial red flags

Also provide:
- Accounting quality assessment

Notes to Accounts:
{section_text}
""",

            # -------------------------------------------------
            # RISK FACTORS
            # -------------------------------------------------

            "risk_factors": f"""
You are a professional risk analyst.

Analyze these Risk Factors.

Focus on:

1. Business risks
2. Operational risks
3. Regulatory risks
4. Financial risks
5. Industry risks
6. Demand risks
7. Supply chain risks
8. Competitive risks
9. Macroeconomic risks

Also provide:

- Overall risk level
- Top red flags
- Risk severity assessment

Risk Section:
{section_text}
""",

            # -------------------------------------------------
            # GOVERNANCE
            # -------------------------------------------------

            "corporate_governance": f"""
You are a corporate governance expert.

Analyze this Corporate Governance section.

Focus on:

1. Board quality
2. Management effectiveness
3. Governance transparency
4. Executive compensation
5. Auditor independence
6. Governance risks
7. Leadership quality
8. Governance red flags

Also provide:

- Governance score (0-100)
- Governance quality assessment

Governance Section:
{section_text}
""",

            # -------------------------------------------------
            # SHAREHOLDING
            # -------------------------------------------------

            "shareholding_pattern": f"""
You are an institutional investment analyst.

Analyze this Shareholding Pattern.

Focus on:

1. Promoter holding trends
2. Institutional confidence
3. FII/DII participation
4. Public shareholding
5. Insider confidence
6. Ownership quality
7. Concentration risks

Also provide:

- Shareholding quality assessment

Shareholding Data:
{section_text}
""",

            # -------------------------------------------------
            # RELATED PARTY
            # -------------------------------------------------

            "related_party_transactions": f"""
You are a forensic financial investigator.

Analyze these Related Party Transactions.

Identify:

1. Suspicious transactions
2. Conflict of interest risks
3. Promoter-linked concerns
4. Subsidiary risks
5. Governance concerns
6. Unusual transactions
7. Fraud indicators

Also provide:

- Overall governance risk
- Transaction transparency assessment

Related Party Data:
{section_text}
""",

            # -------------------------------------------------
            # SEGMENT REPORTING
            # -------------------------------------------------

            "segment_reporting": f"""
You are a business strategy analyst.

Analyze this Segment Reporting section.

Focus on:

1. Revenue drivers
2. Strongest segments
3. Weakest segments
4. Margin expansion opportunities
5. Growth segments
6. Diversification quality
7. Future growth potential
8. Business concentration risks

Also provide:

- Best performing segment
- Future growth opportunities

Segment Reporting:
{section_text}
""",
        }

        base_prompt = prompts.get(
            section_name,
            f"Analyze this section:\n\n"
            f"{section_text}",
        )

        json_instructions = """

CRITICAL REQUIREMENT: You MUST format your entire response as a valid JSON object. Do not include any markdown formatting blocks like ```json or anything else. Just the raw JSON object. Use the following schema exactly:
{
  "summary": "A 2-3 paragraph executive summary of the section.",
  "strategic_findings": ["Finding 1", "Finding 2", "Finding 3"],
  "key_metrics": ["Metric 1", "Metric 2"],
  "red_flags": ["Red flag 1", "Red flag 2"],
  "chart_type": "bar", // MUST be one of: "bar", "line", "pie", or "radar". Choose the best fit for the data.
  "chart_title": "A title for the visualization",
  "chart_data": [
    {"label": "Label 1", "value": 10},
    {"label": "Label 2", "value": 20}
  ] // Extract 3 to 6 key numerical data points from the text to visualize. If no numbers exist, make a proxy metric (like risk severity 1-10) and visualize it.
}
"""
        return base_prompt + json_instructions

    # =========================================================
    # GENERATE AI RESPONSE
    # =========================================================

    def generate_response(
        self,
        prompt: str,
    ) -> Dict[str, Any]:

        try:

            response = self.model.generate_content(
                prompt
            )

            text = response.text.strip()
            # Strip markdown block if present
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()

            try:
                parsed_json = json.loads(text)
                return parsed_json
            except json.JSONDecodeError:
                logger.warning("Failed to decode JSON from Gemini response, returning raw")
                return {"raw_response": text}

        except Exception as e:

            logger.exception(
                "Gemini generation failed"
            )

            return {"raw_response": f"AI analysis failed: {str(e)}"}

    # =========================================================
    # EXTRACT SECTION TEXT
    # =========================================================

    def extract_section_text(
        self,
        section_data: Dict[str, Any],
    ) -> str:

        content = section_data.get(
            "content",
            [],
        )

        texts = []

        for item in content:

            text = item.get(
                "text",
                "",
            )

            if text.strip():

                texts.append(text)

        return "\n\n".join(texts)

    # =========================================================
    # SAVE ANALYSIS
    # =========================================================

    def save_analysis(
        self,
        analysis_data: Dict[str, Any],
        output_name: str,
    ) -> str:

        output_file = (
            self.output_dir /
            f"{output_name}.json"
        )

        try:

            with open(
                output_file,
                "w",
                encoding="utf-8",
            ) as file_obj:

                json.dump(
                    analysis_data,
                    file_obj,
                    indent=4,
                    ensure_ascii=False,
                )

            logger.info(
                f"Saved AI analysis: "
                f"{output_file}"
            )

            return str(output_file.resolve())

        except Exception as e:

            logger.exception(
                "Failed saving analysis"
            )

            raise RuntimeError(str(e))

    # =========================================================
    # GET AVAILABLE SECTIONS
    # =========================================================

    def get_available_sections(
        self,
    ) -> Dict[str, str]:

        return self.SECTION_TITLES


# =============================================================
# TESTING
# =============================================================

if __name__ == "__main__":

    logging.basicConfig(
        level=logging.INFO
    )

    GEMINI_API_KEY = "YOUR_API_KEY"

    analyzer = AIAnalyzer(
        api_key=GEMINI_API_KEY
    )

    sample_file = (
        "data/parsed_reports/"
        "sample_sections.json"
    )

    if Path(sample_file).exists():

        with open(
            sample_file,
            "r",
            encoding="utf-8",
        ) as file_obj:

            classified_data = json.load(
                file_obj
            )

        result = analyzer.analyze_section(
            classified_data=
                classified_data,

            section_name=
                "risk_factors",
        )

        print(
            json.dumps(
                result,
                indent=2,
            )
        )

    else:

        print(
            f"Sample file not found: "
            f"{sample_file}"
        )