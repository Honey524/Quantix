import json
import logging
import re
from pathlib import Path
from typing import List, Dict, Any

from sentence_transformers import SentenceTransformer


logger = logging.getLogger(__name__)


class EmbeddingService:
    """
    Production-grade embedding service for
    Annual Report RAG pipeline.

    Features:
    - Smart chunking
    - SentenceTransformer embeddings
    - Metadata preservation
    - JSON export
    - Chroma-ready format
    """

    def __init__(
        self,
        model_name: str = "all-MiniLM-L6-v2",
        embedding_output_dir: str = "data/embeddings",
        chunk_size: int = 800,
        chunk_overlap: int = 150,
    ) -> None:

        logger.info(f"Loading embedding model: {model_name}")

        self.model = SentenceTransformer(model_name)

        self.embedding_output_dir = Path(
            embedding_output_dir
        )

        self.embedding_output_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

        self.chunk_size = chunk_size

        self.chunk_overlap = chunk_overlap

    # =========================================================
    # MAIN PIPELINE
    # =========================================================

    def process_document(
        self,
        classified_data: Dict[str, Any],
        save_output: bool = True,
    ) -> Dict[str, Any]:

        logger.info("Starting embedding pipeline")

        company_name = classified_data.get(
            "company_name"
        )
        if company_name:
            company_name = re.sub(r"[^a-zA-Z0-9_\-]", "_", company_name.strip())
            company_name = re.sub(r"_+", "_", company_name)

        year = classified_data.get("year")
        if year is not None:
            try:
                year = int(year)
            except (ValueError, TypeError):
                pass

        sections = classified_data.get(
            "sections",
            {},
        )

        all_chunks = []

        chunk_counter = 0

        # -----------------------------------------------------
        # PROCESS EACH SECTION
        # -----------------------------------------------------

        for section_name, section_data in sections.items():

            content_items = section_data.get(
                "content",
                [],
            )

            for item in content_items:

                page_number = item.get(
                    "page_number"
                )

                text = item.get("text", "")

                if not text.strip():
                    continue

                text_chunks = self.chunk_text(text)

                for chunk in text_chunks:

                    embedding = self.generate_embedding(
                        chunk
                    )

                    chunk_data = {
                        "chunk_id": (
                            f"{company_name}_"
                            f"{year}_"
                            f"{chunk_counter}"
                        ),

                        "company_name": company_name,

                        "year": year,

                        "section": section_name,

                        "page_number": page_number,

                        "text": chunk,

                        "embedding": embedding,

                        "text_length": len(chunk),
                    }

                    all_chunks.append(chunk_data)

                    chunk_counter += 1

        result = {
            "company_name": company_name,
            "year": year,
            "total_chunks": len(all_chunks),
            "chunks": all_chunks,
        }

        # -----------------------------------------------------
        # SAVE OUTPUT
        # -----------------------------------------------------

        if save_output:

            output_name = (
                f"{company_name}_{year}_embeddings"
            )

            self.save_embeddings(
                result,
                output_name,
            )

        logger.info(
            f"Embedding pipeline completed | "
            f"Total Chunks: {len(all_chunks)}"
        )

        return result

    # =========================================================
    # SMART CHUNKING
    # =========================================================

    def chunk_text(
        self,
        text: str,
    ) -> List[str]:

        text = text.strip()

        if not text:
            return []

        words = text.split()

        chunks = []

        start = 0

        while start < len(words):

            end = start + self.chunk_size

            chunk_words = words[start:end]

            chunk = " ".join(chunk_words)

            chunks.append(chunk)

            start += (
                self.chunk_size
                - self.chunk_overlap
            )

        return chunks

    # =========================================================
    # GENERATE EMBEDDING
    # =========================================================

    def generate_embedding(
        self,
        text: str,
    ) -> List[float]:

        try:

            embedding = self.model.encode(
                text,
                normalize_embeddings=True,
            )

            return embedding.tolist()

        except Exception as e:

            logger.exception(
                "Embedding generation failed"
            )

            raise RuntimeError(str(e))

    # =========================================================
    # GENERATE QUERY EMBEDDING
    # =========================================================

    def generate_query_embedding(
        self,
        query: str,
    ) -> List[float]:

        return self.generate_embedding(query)

    # =========================================================
    # PREPARE CHROMA FORMAT
    # =========================================================

    def prepare_chroma_documents(
        self,
        embedding_data: Dict[str, Any],
    ) -> Dict[str, List]:

        documents = []

        embeddings = []

        metadatas = []

        ids = []

        chunks = embedding_data.get(
            "chunks",
            [],
        )

        for chunk in chunks:

            documents.append(chunk["text"])

            embeddings.append(chunk["embedding"])

            ids.append(chunk["chunk_id"])

            metadatas.append(
                {
                    "company_name": chunk[
                        "company_name"
                    ],

                    "year": chunk["year"],

                    "section": chunk["section"],

                    "page_number": chunk[
                        "page_number"
                    ],
                }
            )

        return {
            "documents": documents,
            "embeddings": embeddings,
            "metadatas": metadatas,
            "ids": ids,
        }

    # =========================================================
    # SAVE EMBEDDINGS
    # =========================================================

    def save_embeddings(
        self,
        embedding_data: Dict[str, Any],
        output_name: str,
    ) -> str:

        output_file = (
            self.embedding_output_dir /
            f"{output_name}.json"
        )

        try:

            with open(
                output_file,
                "w",
                encoding="utf-8",
            ) as file_obj:

                json.dump(
                    embedding_data,
                    file_obj,
                    indent=4,
                    ensure_ascii=False,
                )

            logger.info(
                f"Saved embeddings: {output_file}"
            )

            return str(output_file.resolve())

        except Exception as e:

            logger.exception(
                "Failed saving embeddings"
            )

            raise RuntimeError(str(e))

    # =========================================================
    # LOAD EMBEDDINGS
    # =========================================================

    def load_embeddings(
        self,
        file_path: str,
    ) -> Dict[str, Any]:

        file_path_obj = Path(file_path)

        if not file_path_obj.exists():

            raise FileNotFoundError(
                f"Embedding file not found: "
                f"{file_path}"
            )

        try:

            with open(
                file_path_obj,
                "r",
                encoding="utf-8",
            ) as file_obj:

                data = json.load(file_obj)

            return data

        except Exception as e:

            logger.exception(
                "Failed loading embeddings"
            )

            raise RuntimeError(str(e))

    # =========================================================
    # GET SECTION CHUNKS
    # =========================================================

    def get_section_chunks(
        self,
        embedding_data: Dict[str, Any],
        section_name: str,
    ) -> List[Dict[str, Any]]:

        chunks = embedding_data.get(
            "chunks",
            [],
        )

        return [
            chunk
            for chunk in chunks
            if chunk.get("section")
            == section_name
        ]

    # =========================================================
    # GET PAGE CHUNKS
    # =========================================================

    def get_page_chunks(
        self,
        embedding_data: Dict[str, Any],
        page_number: int,
    ) -> List[Dict[str, Any]]:

        chunks = embedding_data.get(
            "chunks",
            [],
        )

        return [
            chunk
            for chunk in chunks
            if chunk.get("page_number")
            == page_number
        ]

    # =========================================================
    # GENERATE STATISTICS
    # =========================================================

    def generate_statistics(
        self,
        embedding_data: Dict[str, Any],
    ) -> Dict[str, Any]:

        chunks = embedding_data.get(
            "chunks",
            [],
        )

        section_distribution = {}

        total_text_length = 0

        for chunk in chunks:

            section = chunk["section"]

            section_distribution[section] = (
                section_distribution.get(
                    section,
                    0,
                ) + 1
            )

            total_text_length += chunk[
                "text_length"
            ]

        average_chunk_length = 0

        if chunks:

            average_chunk_length = (
                total_text_length / len(chunks)
            )

        return {
            "total_chunks": len(chunks),

            "average_chunk_length":
                round(average_chunk_length, 2),

            "section_distribution":
                section_distribution,
        }


# =============================================================
# TESTING
# =============================================================

if __name__ == "__main__":

    logging.basicConfig(level=logging.INFO)

    embedding_service = EmbeddingService()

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

        result = (
            embedding_service.process_document(
                classified_data
            )
        )

        print(
            json.dumps(
                embedding_service.generate_statistics(
                    result
                ),
                indent=4,
            )
        )

    else:
        print(
            f"Sample file not found: "
            f"{sample_file}"
        )