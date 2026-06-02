import logging

import google.generativeai as genai


logger = logging.getLogger(__name__)


class ChatbotService:
    """
    Production-grade Financial RAG Chatbot Service

    Features:
    - Gemini-powered chatbot
    - Financial reasoning
    - Context-aware responses
    - Hallucination control
    - Source-grounded answers
    """

    def __init__(
        self,
        api_key: str,
        model_name: str = "gemini-1.5-flash",
    ) -> None:

        genai.configure(api_key=api_key)

        self.model = genai.GenerativeModel(
            model_name
        )

    # =========================================================
    # MAIN CHATBOT RESPONSE
    # =========================================================

    def generate_response(
        self,
        query: str,
        context: str,
        market_context: str = "",
    ) -> str:

        logger.info(
            f"Generating chatbot response "
            f"for query: {query}"
        )

        if not context or not context.strip():
            if not market_context or not market_context.strip():
                return "No relevant context was found in the annual report database for this query. Please make sure that the company report has been fully discovered and processed."

        prompt = self.build_prompt(
            query=query,
            context=context,
            market_context=market_context,
        )

        try:

            response = self.model.generate_content(
                prompt
            )

            return response.text.strip()

        except Exception as e:

            logger.exception(
                "Chatbot generation failed"
            )

            return (
                "Unable to generate response. "
                f"Error: {str(e)}"
            )

    # =========================================================
    # PROMPT BUILDER
    # =========================================================

    def build_prompt(
        self,
        query: str,
        context: str,
        market_context: str = "",
    ) -> str:

        market_section = ""
        if market_context and market_context.strip():
            market_section = f"\n==================================================\nREAL-TIME MARKET DATA (Use for pricing, valuation, market queries)\n==================================================\n{market_context}\n"

        return f"""
You are an expert financial analyst and
annual report research assistant.

Your job is to answer ONLY using the
provided context.

IMPORTANT RULES:

1. Do NOT hallucinate.
2. Do NOT invent financial data.
3. If information is unavailable,
   clearly say:
   "The provided context does not provide
    sufficient information."

4. Keep responses:
   - professional
   - concise
   - finance-focused

5. Mention:
   - risks
   - opportunities
   - management commentary
   - financial implications
   whenever relevant.

6. If the query involves:
   - risks
   - governance
   - debt
   - cash flow
   highlight warning signs clearly.

7. For questions about stock price, market cap, P/E ratio,
   or current market performance, explicitly use the 
   REAL-TIME MARKET DATA provided below.

==================================================
ANNUAL REPORT CONTEXT
==================================================

{context}
{market_section}
==================================================
USER QUESTION
==================================================

{query}

==================================================
FINAL ANSWER
==================================================
"""


# =============================================================
# TESTING
# =============================================================

if __name__ == "__main__":

    logging.basicConfig(
        level=logging.INFO
    )

    GEMINI_API_KEY = "YOUR_API_KEY"

    chatbot_service = ChatbotService(
        api_key=GEMINI_API_KEY
    )

    sample_context = """
TCS management stated that
future growth will be driven by AI,
cloud migration, and enterprise
digital transformation.

The company plans significant
investments in AI infrastructure.
"""

    sample_query = (
        "What are the future growth "
        "drivers?"
    )

    response = (
        chatbot_service.generate_response(
            query=sample_query,
            context=sample_context,
        )
    )

    print(response)