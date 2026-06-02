import logging
from typing import Dict, List, Any

import numpy as np

from services.embedding_service import (
    EmbeddingService,
)
from services.chroma_service import (
    ChromaService,
)


logger = logging.getLogger(__name__)


class RAGService:
    """
    Production-grade RAG retrieval service
    for Annual Report Financial Chatbot.

    Features:
    - Semantic search
    - Section-aware retrieval
    - Metadata filtering
    - Context generation
    - Financial query optimization
    """

    def __init__(
        self,
        embedding_model: str = (
            "all-MiniLM-L6-v2"
        ),
        top_k: int = 5,
    ) -> None:

        self.embedding_service = (
            EmbeddingService(
                model_name=embedding_model
            )
        )

        self.chroma_service = ChromaService()

        self.top_k = top_k

    # =========================================================
    # MAIN QUERY PIPELINE
    # =========================================================

    def query(
        self,
        user_query: str,
        company_name: str | None = None,
        year: int | None = None,
        section_filter: str | None = None,
        top_k: int | None = None,
    ) -> Dict[str, Any]:

        logger.info(
            f"Running RAG Query: {user_query}"
        )

        if top_k is None:
            top_k = self.top_k

        # -----------------------------------------------------
        # CLASSIFY QUERY TYPE
        # -----------------------------------------------------

        detected_section = (
            self.detect_query_section(
                user_query
            )
        )

        # Do not restrict vector search by keyword-detected section.
        # Restrict ONLY if the user explicitly requested a section filter.
        db_section = section_filter

        # -----------------------------------------------------
        # GENERATE QUERY EMBEDDING
        # -----------------------------------------------------

        query_embedding = (
            self.embedding_service
            .generate_query_embedding(
                user_query
            )
        )

        # -----------------------------------------------------
        # VECTOR SEARCH
        # -----------------------------------------------------

        # Increase top_k for database retrieval to allow for text-based deduplication
        retrieval_k = max(15, top_k * 2)

        search_results = (
            self.chroma_service.search(
                query_embedding=query_embedding,
                company_name=company_name,
                year=year,
                section=db_section,
                top_k=retrieval_k,
            )
        )

        # -----------------------------------------------------
        # DEDUPLICATE CHUNKS BY TEXT CONTENT
        # -----------------------------------------------------

        seen_texts = set()
        unique_results = []
        for res in search_results:
            normalized_text = res.get("text", "").strip().lower()
            text_fingerprint = normalized_text[:150]
            if text_fingerprint not in seen_texts:
                seen_texts.add(text_fingerprint)
                unique_results.append(res)

        search_results = unique_results[:top_k]

        # -----------------------------------------------------
        # BUILD CONTEXT
        # -----------------------------------------------------

        context = self.build_context(
            search_results
        )

        # -----------------------------------------------------
        # FORMAT SOURCES
        # -----------------------------------------------------

        sources = self.format_sources(
            search_results
        )

        return {
            "query": user_query,

            "detected_section":
                detected_section,

            "context": context,

            "sources": sources,

            "total_results":
                len(search_results),

            "retrieved_chunks":
                search_results,
        }

    # =========================================================
    # DETECT QUERY SECTION
    # =========================================================

    def detect_query_section(
        self,
        query: str,
    ) -> str | None:

        query = query.lower()

        section_keywords = {

            "mdna": [
                "strategy",
                "future",
                "guidance",
                "management",
                "growth",
                "expansion",
                "outlook",
                "business overview",
            ],

            "risk_factors": [
                "risk",
                "threat",
                "uncertainty",
                "challenge",
                "problem",
                "concern",
            ],

            "financial_statements": [
                "revenue",
                "profit",
                "loss",
                "cash flow",
                "balance sheet",
                "debt",
                "margin",
                "financial",
            ],

            "corporate_governance": [
                "board",
                "director",
                "management",
                "governance",
                "executive",
                "committee",
            ],

            "shareholding_pattern": [
                "shareholding",
                "promoter",
                "institutional",
                "fii",
                "dii",
                "holding",
            ],

            "related_party_transactions": [
                "related party",
                "subsidiary",
                "promoter transactions",
            ],

            "segment_reporting": [
                "segment",
                "division",
                "business unit",
                "revenue driver",
            ],

            "capex_expansion": [
                "capex",
                "capacity",
                "expansion",
                "manufacturing",
                "plant",
                "project",
            ],
        }

        for section, keywords in (
            section_keywords.items()
        ):

            for keyword in keywords:

                if keyword in query:
                    return section

        return None

    # =========================================================
    # BUILD CONTEXT
    # =========================================================

    def build_context(
        self,
        search_results: List[Dict[str, Any]],
    ) -> str:

        context_parts = []

        for index, result in enumerate(
            search_results,
            start=1,
        ):

            section = result.get(
                "section",
                "unknown",
            )

            page_number = result.get(
                "page_number",
                "N/A",
            )

            text = result.get("text", "")

            context_parts.append(
                f"""
[Context {index}]
Section: {section}
Page: {page_number}

{text}
"""
            )

        return "\n\n".join(
            context_parts
        ).strip()

    # =========================================================
    # FORMAT SOURCES
    # =========================================================

    def format_sources(
        self,
        search_results: List[Dict[str, Any]],
    ) -> List[Dict[str, Any]]:

        formatted_sources = []

        for result in search_results:

            formatted_sources.append(
                {
                    "company_name":
                        result.get(
                            "company_name"
                        ),

                    "year":
                        result.get("year"),

                    "section":
                        result.get("section"),

                    "page_number":
                        result.get(
                            "page_number"
                        ),

                    "text":
                        result.get("text"),

                    "similarity_score":
                        round(
                            result.get(
                                "score",
                                0,
                            ),
                            4,
                        ),
                }
            )

        return formatted_sources

    # =========================================================
    # HYBRID RETRIEVAL
    # =========================================================

    def hybrid_search(
        self,
        user_query: str,
        keyword_filter: str | None = None,
        company_name: str | None = None,
        year: int | None = None,
    ) -> Dict[str, Any]:

        rag_results = self.query(
            user_query=user_query,
            company_name=company_name,
            year=year,
        )

        if keyword_filter:

            filtered_chunks = []

            for chunk in rag_results[
                "retrieved_chunks"
            ]:

                text = chunk.get(
                    "text",
                    "",
                ).lower()

                if keyword_filter.lower() in text:

                    filtered_chunks.append(
                        chunk
                    )

            rag_results[
                "retrieved_chunks"
            ] = filtered_chunks

            rag_results[
                "context"
            ] = self.build_context(
                filtered_chunks
            )

        return rag_results

    # =========================================================
    # RERANK RESULTS
    # =========================================================

    def rerank_results(
        self,
        query_embedding: List[float],
        results: List[Dict[str, Any]],
    ) -> List[Dict[str, Any]]:

        reranked_results = []

        query_embedding_np = np.array(
            query_embedding
        )

        for result in results:

            chunk_embedding = np.array(
                result.get(
                    "embedding",
                    [],
                )
            )

            if len(chunk_embedding) == 0:
                continue

            similarity = np.dot(
                query_embedding_np,
                chunk_embedding,
            )

            result["score"] = float(
                similarity
            )

            reranked_results.append(
                result
            )

        reranked_results.sort(
            key=lambda x: x["score"],
            reverse=True,
        )

        return reranked_results

    # =========================================================
    # GET SECTION CONTEXT
    # =========================================================

    def get_section_context(
        self,
        section_name: str,
        company_name: str | None = None,
        year: int | None = None,
    ) -> str:

        logger.info(
            f"Fetching section context: "
            f"{section_name}"
        )

        search_results = (
            self.chroma_service.search_by_section(
                section=section_name,
                company_name=company_name,
                year=year,
            )
        )

        return self.build_context(
            search_results
        )

    # =========================================================
    # GENERATE QUERY INSIGHTS
    # =========================================================

    def generate_query_insights(
        self,
        search_results: List[Dict[str, Any]],
    ) -> Dict[str, Any]:

        sections = {}

        pages = []

        for result in search_results:

            section = result.get(
                "section"
            )

            page = result.get(
                "page_number"
            )

            sections[section] = (
                sections.get(section, 0)
                + 1
            )

            pages.append(page)

        return {
            "sections_used": sections,

            "unique_pages":
                len(set(pages)),

            "pages_referenced":
                sorted(list(set(pages))),
        }


# =============================================================
# TESTING
# =============================================================

if __name__ == "__main__":

    logging.basicConfig(
        level=logging.INFO
    )

    rag_service = RAGService()

    sample_query = (
        "What are the major "
        "business risks?"
    )

    response = rag_service.query(
        user_query=sample_query,
        company_name="TCS",
        year=2024,
    )

    print("\n========== RAG RESULT ==========\n")

    print(response["context"])

    print("\n========== SOURCES ==========\n")

    for source in response["sources"]:

        print(source)