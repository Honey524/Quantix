import logging
import re
from pathlib import Path
from typing import Dict, List, Any

import chromadb
from chromadb.config import Settings


logger = logging.getLogger(__name__)


class ChromaService:
    """
    Production-grade ChromaDB service
    for Financial RAG System.

    Features:
    - Persistent vector storage
    - Similarity search
    - Metadata filtering
    - Section-aware retrieval
    - Company/year filtering
    """

    def __init__(
        self,
        db_path: str = "data/chroma_db",
        collection_name: str = "annual_reports",
    ) -> None:

        self.db_path = Path(db_path)

        self.db_path.mkdir(
            parents=True,
            exist_ok=True,
        )

        # -----------------------------------------------------
        # CHROMA CLIENT
        # -----------------------------------------------------

        self.client = (
            chromadb.PersistentClient(
                path=str(self.db_path),
                settings=Settings(
                    anonymized_telemetry=False
                ),
            )
        )

        # -----------------------------------------------------
        # COLLECTION
        # -----------------------------------------------------

        self.collection = (
            self.client.get_or_create_collection(
                name=collection_name,
                metadata={
                    "description":
                        "Financial Annual Reports"
                },
            )
        )

        logger.info(
            f"Initialized ChromaDB "
            f"collection: {collection_name}"
        )

    # =========================================================
    # STORE EMBEDDINGS
    # =========================================================

    def store_embeddings(
        self,
        chroma_data: Dict[str, List],
    ) -> Dict[str, Any]:

        logger.info(
            "Storing embeddings in ChromaDB"
        )

        try:

            self.collection.add(
                documents=
                    chroma_data["documents"],

                embeddings=
                    chroma_data["embeddings"],

                metadatas=
                    chroma_data["metadatas"],

                ids=
                    chroma_data["ids"],
            )

            logger.info(
                f"Stored "
                f"{len(chroma_data['ids'])} "
                f"chunks"
            )

            return {
                "available": True,

                "stored_chunks":
                    len(chroma_data["ids"]),
            }

        except Exception as e:

            logger.exception(
                "Failed storing embeddings"
            )

            return {
                "available": False,
                "error": str(e),
            }

    # =========================================================
    # VECTOR SEARCH
    # =========================================================

    def search(
        self,
        query_embedding: List[float],
        company_name: str | None = None,
        year: int | None = None,
        section: str | None = None,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:

        logger.info(
            "Running vector similarity search"
        )

        try:

            where_filter = (
                self.build_filter(
                    company_name=
                        company_name,

                    year=year,

                    section=section,
                )
            )

            results = self.collection.query(
                query_embeddings=[
                    query_embedding
                ],

                n_results=top_k,

                where=where_filter
                if where_filter else None,
            )

            return self.format_results(
                results
            )

        except Exception as e:

            logger.exception(
                "Vector search failed"
            )

            return []

    # =========================================================
    # SEARCH BY SECTION
    # =========================================================

    def search_by_section(
        self,
        section: str,
        company_name: str | None = None,
        year: int | None = None,
        limit: int = 10,
    ) -> List[Dict[str, Any]]:

        logger.info(
            f"Fetching section: {section}"
        )

        try:

            where_filter = (
                self.build_filter(
                    company_name=
                        company_name,

                    year=year,

                    section=section,
                )
            )

            results = self.collection.get(
                where=where_filter,
                limit=limit,
            )

            return self.format_get_results(
                results
            )

        except Exception as e:

            logger.exception(
                "Section retrieval failed"
            )

            return []

    # =========================================================
    # FILTER BUILDER
    # =========================================================

    def build_filter(
        self,
        company_name: str | None = None,
        year: int | None = None,
        section: str | None = None,
    ) -> Dict[str, Any]:

        filters = {}

        if company_name:
            safe_company = re.sub(r"[^a-zA-Z0-9_\-]", "_", company_name.strip())
            safe_company = re.sub(r"_+", "_", safe_company)
            filters["company_name"] = safe_company

        if year:
            filters["year"] = int(year)

        if section:
            filters["section"] = section

        if len(filters) > 1:
            return {"$and": [{k: v} for k, v in filters.items()]}
        return filters

    # =========================================================
    # FORMAT SEARCH RESULTS
    # =========================================================

    def format_results(
        self,
        results: Any,
    ) -> List[Dict[str, Any]]:

        formatted_results = []

        documents = results.get(
            "documents",
            [[]],
        )[0]

        metadatas = results.get(
            "metadatas",
            [[]],
        )[0]

        distances = results.get(
            "distances",
            [[]],
        )[0]

        ids = results.get(
            "ids",
            [[]],
        )[0]

        for i in range(
            len(documents)
        ):

            metadata = (
                metadatas[i]
                if i < len(metadatas)
                else {}
            )

            distance = (
                distances[i]
                if i < len(distances)
                else 0
            )

            similarity_score = (
                1 - distance
            )

            formatted_results.append(
                {
                    "chunk_id":
                        ids[i],

                    "text":
                        documents[i],

                    "company_name":
                        metadata.get(
                            "company_name"
                        ),

                    "year":
                        metadata.get(
                            "year"
                        ),

                    "section":
                        metadata.get(
                            "section"
                        ),

                    "page_number":
                        metadata.get(
                            "page_number"
                        ),

                    "score":
                        similarity_score,
                }
            )

        return formatted_results

    # =========================================================
    # FORMAT GET RESULTS
    # =========================================================

    def format_get_results(
        self,
        results: Any,
    ) -> List[Dict[str, Any]]:

        formatted_results = []

        documents = results.get(
            "documents",
            [],
        )

        metadatas = results.get(
            "metadatas",
            [],
        )

        ids = results.get(
            "ids",
            [],
        )

        for i in range(
            len(documents)
        ):

            metadata = (
                metadatas[i]
                if i < len(metadatas)
                else {}
            )

            formatted_results.append(
                {
                    "chunk_id":
                        ids[i],

                    "text":
                        documents[i],

                    "company_name":
                        metadata.get(
                            "company_name"
                        ),

                    "year":
                        metadata.get(
                            "year"
                        ),

                    "section":
                        metadata.get(
                            "section"
                        ),

                    "page_number":
                        metadata.get(
                            "page_number"
                        ),
                }
            )

        return formatted_results

    # =========================================================
    # DELETE COMPANY DATA
    # =========================================================

    def delete_company_data(
        self,
        company_name: str,
        year: int | None = None,
    ) -> Dict[str, Any]:

        logger.info(
            f"Deleting vectors for "
            f"{company_name}"
        )

        try:

            where_filter: Dict[str, Any] = {
                "company_name":
                    company_name
            }

            if year:

                where_filter["year"] = (
                    year
                )

            self.collection.delete(
                where=where_filter
            )

            return {
                "available": True,
                "message":
                    "Company data deleted",
            }

        except Exception as e:

            logger.exception(
                "Delete operation failed"
            )

            return {
                "available": False,
                "error": str(e),
            }

    # =========================================================
    # GET COLLECTION STATS
    # =========================================================

    def get_collection_stats(
        self,
    ) -> Dict[str, Any]:

        try:

            total_documents = (
                self.collection.count()
            )

            return {
                "available": True,

                "collection_name":
                    self.collection.name,

                "total_documents":
                    total_documents,
            }

        except Exception as e:

            logger.exception(
                "Failed fetching stats"
            )

            return {
                "available": False,
                "error": str(e),
            }

    # =========================================================
    # RESET COLLECTION
    # =========================================================

    def reset_collection(
        self,
    ) -> Dict[str, Any]:

        try:

            collection_name = (
                self.collection.name
            )

            self.client.delete_collection(
                collection_name
            )

            self.collection = (
                self.client
                .get_or_create_collection(
                    name=collection_name
                )
            )

            logger.info(
                "Collection reset successful"
            )

            return {
                "available": True,
                "message":
                    "Collection reset",
            }

        except Exception as e:

            logger.exception(
                "Collection reset failed"
            )

            return {
                "available": False,
                "error": str(e),
            }


# =============================================================
# TESTING
# =============================================================

if __name__ == "__main__":

    logging.basicConfig(
        level=logging.INFO
    )

    chroma_service = ChromaService()

    stats = (
        chroma_service
        .get_collection_stats()
    )

    print(stats)