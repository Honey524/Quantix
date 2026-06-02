from flask import (
    Blueprint,
    request,
    jsonify,
)

from config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
)

from services.rag_service import (
    RAGService,
)

from services.chatbot_service import (
    ChatbotService,
)

from services.stock_service import (
    NSEStockFetcher,
)


rag_bp = Blueprint(
    "rag",
    __name__,
)


# ============================================================
# SERVICES
# ============================================================

rag_service = RAGService()

chatbot_service = ChatbotService(
    api_key=GEMINI_API_KEY,
    model_name=GEMINI_MODEL,
)


# ============================================================
# CHAT WITH ANNUAL REPORT
# ============================================================

@rag_bp.route(
    "/chat",
    methods=["POST"],
)
def chat():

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

        query = data.get("query")

        company_name = data.get(
            "company_name"
        )

        year = data.get("year")

        section = data.get("section")

        if not query:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "query required",
                }
            ), 400

        # ----------------------------------------------------
        # RAG RETRIEVAL
        # ----------------------------------------------------

        rag_result = rag_service.query(
            user_query=query,

            company_name=company_name,

            year=year,

            section_filter=section,

            top_k=5,
        )

        # ----------------------------------------------------
        # REAL-TIME MARKET DATA FETCHING
        # ----------------------------------------------------
        market_context = ""
        market_keywords = ["price", "open", "close", "high", "low", "market cap", "volume", "pe ratio", "p/e", "valuation", "shares", "stock", "trade"]
        
        if company_name and any(k in query.lower() for k in market_keywords):
            try:
                fetcher = NSEStockFetcher()
                matches = fetcher.search_company(company_name)
                if matches:
                    best = fetcher.pick_best_match(company_name, matches)
                    fin = fetcher.get_yahoo_basic_financials(best)
                    
                    mc = []
                    mc.append(f"Company: {fin.get('matched_company')}")
                    mc.append(f"Current Price: {fin.get('last_price')}")
                    mc.append(f"Open: {fin.get('open')}")
                    mc.append(f"Previous Close: {fin.get('previous_close')}")
                    mc.append(f"Day High: {fin.get('day_high')}")
                    mc.append(f"Day Low: {fin.get('day_low')}")
                    mc.append(f"52 Week High: {fin.get('week_52_high')}")
                    mc.append(f"52 Week Low: {fin.get('week_52_low')}")
                    mc.append(f"Market Cap (Cr): {fin.get('market_cap_cr')}")
                    mc.append(f"P/E Ratio: {fin.get('pe_ratio')}")
                    mc.append(f"Volume (Lakh): {fin.get('daily_traded_volume_lakh')}")
                    
                    market_context = "\n".join(mc)
            except Exception as e:
                pass # Silently fail and fallback to standard RAG if Yahoo Finance fails

        # ----------------------------------------------------
        # CHATBOT RESPONSE
        # ----------------------------------------------------

        chatbot_response = (
            chatbot_service.generate_response(
                query=query,

                context=
                    rag_result["context"],
                    
                market_context=market_context,
            )
        )

        # ----------------------------------------------------
        # FINAL RESPONSE
        # ----------------------------------------------------

        return jsonify(
            {
                "available": True,

                "query": query,

                "answer":
                    chatbot_response,

                "sources":
                    rag_result["sources"],

                "detected_section":
                    rag_result[
                        "detected_section"
                    ],

                "total_results":
                    rag_result[
                        "total_results"
                    ],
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
# SEARCH CONTEXT ONLY
# ============================================================

@rag_bp.route(
    "/search-context",
    methods=["POST"],
)
def search_context():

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

        query = data.get("query")

        company_name = data.get(
            "company_name"
        )

        year = data.get("year")

        section = data.get("section")

        if not query:

            return jsonify(
                {
                    "available": False,
                    "error":
                        "query required",
                }
            ), 400

        # ----------------------------------------------------
        # SEARCH ONLY
        # ----------------------------------------------------

        rag_result = rag_service.query(
            user_query=query,

            company_name=company_name,

            year=year,

            section_filter=section,

            top_k=5,
        )

        return jsonify(
            {
                "available": True,

                "query": query,

                "context":
                    rag_result["context"],

                "sources":
                    rag_result["sources"],

                "detected_section":
                    rag_result[
                        "detected_section"
                    ],

                "retrieved_chunks":
                    rag_result[
                        "retrieved_chunks"
                    ],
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
# GET AVAILABLE SECTIONS
# ============================================================

@rag_bp.route(
    "/rag-sections",
    methods=["GET"],
)
def get_rag_sections():

    sections = [
        "mdna",
        "financial_statements",
        "notes_to_accounts",
        "risk_factors",
        "corporate_governance",
        "shareholding_pattern",
        "related_party_transactions",
        "segment_reporting",
    ]

    return jsonify(
        {
            "available": True,
            "sections": sections,
        }
    )


# ============================================================
# HEALTH CHECK
# ============================================================

@rag_bp.route(
    "/rag-health",
    methods=["GET"],
)
def rag_health():

    try:

        stats = (
            rag_service
            .chroma_service
            .get_collection_stats()
        )

        return jsonify(
            {
                "available": True,

                "status": "healthy",

                "vector_database":
                    stats,
            }
        )

    except Exception as e:

        return jsonify(
            {
                "available": False,
                "status": "unhealthy",
                "error": str(e),
            }
        ), 500