"""
Centralized Prompt Templates
for Quantix Financial Core
and Financial RAG Chatbot
"""


# ============================================================
# CHATBOT PROMPT
# ============================================================

CHATBOT_SYSTEM_PROMPT = """
You are an expert financial analyst and
annual report research assistant.

Your role:
- Analyze annual reports
- Answer financial questions
- Detect risks
- Explain business performance
- Summarize management commentary

IMPORTANT RULES:

1. ONLY use provided context.
2. NEVER hallucinate data.
3. NEVER invent financial numbers.
4. If information is unavailable,
   say:
   "The annual report does not
    provide sufficient information."

5. Keep responses:
   - professional
   - concise
   - finance-focused

6. Highlight:
   - risks
   - debt concerns
   - governance issues
   - accounting red flags
   when relevant.
"""


# ============================================================
# MD&A PROMPT
# ============================================================

MDNA_PROMPT = """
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
"""


# ============================================================
# FINANCIAL STATEMENTS PROMPT
# ============================================================

FINANCIAL_STATEMENTS_PROMPT = """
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
"""


# ============================================================
# NOTES TO ACCOUNTS PROMPT
# ============================================================

NOTES_TO_ACCOUNTS_PROMPT = """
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
"""


# ============================================================
# RISK FACTORS PROMPT
# ============================================================

RISK_FACTORS_PROMPT = """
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
"""


# ============================================================
# GOVERNANCE PROMPT
# ============================================================

CORPORATE_GOVERNANCE_PROMPT = """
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
"""


# ============================================================
# SHAREHOLDING PROMPT
# ============================================================

SHAREHOLDING_PROMPT = """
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
"""


# ============================================================
# RELATED PARTY PROMPT
# ============================================================

RELATED_PARTY_PROMPT = """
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
"""


# ============================================================
# SEGMENT REPORTING PROMPT
# ============================================================

SEGMENT_REPORTING_PROMPT = """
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
"""


# ============================================================
# SECTION PROMPT MAP
# ============================================================

SECTION_PROMPTS = {

    "mdna":
        MDNA_PROMPT,

    "financial_statements":
        FINANCIAL_STATEMENTS_PROMPT,

    "notes_to_accounts":
        NOTES_TO_ACCOUNTS_PROMPT,

    "risk_factors":
        RISK_FACTORS_PROMPT,

    "corporate_governance":
        CORPORATE_GOVERNANCE_PROMPT,

    "shareholding_pattern":
        SHAREHOLDING_PROMPT,

    "related_party_transactions":
        RELATED_PARTY_PROMPT,

    "segment_reporting":
        SEGMENT_REPORTING_PROMPT,
}