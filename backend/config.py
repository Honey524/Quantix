import os
import secrets

from pathlib import Path

from dotenv import load_dotenv


# ============================================================
# LOAD ENV VARIABLES
# ============================================================

load_dotenv()


# ============================================================
# BASE DIRECTORY
# ============================================================

BASE_DIR = Path(
    __file__
).resolve().parent


# ============================================================
# APP CONFIG
# ============================================================

DEBUG = True

HOST = "0.0.0.0"

PORT = 5000

SECRET_KEY = os.getenv(
    "SECRET_KEY",
    secrets.token_hex(32),
)


# ============================================================
# API KEYS
# ============================================================

GEMINI_API_KEY = os.getenv(
    "GEMINI_API_KEY", ""
)

UPSTOX_CLIENT_ID = os.getenv("UPSTOX_CLIENT_ID")
UPSTOX_CLIENT_SECRET = os.getenv("UPSTOX_CLIENT_SECRET")
UPSTOX_REDIRECT_URI = os.getenv("UPSTOX_REDIRECT_URI")
UPSTOX_API_KEY = os.getenv("UPSTOX_API_KEY") # Sometimes people use a single key format


GOOGLE_CLIENT_ID = os.getenv(
    "GOOGLE_CLIENT_ID"
)

if GOOGLE_CLIENT_ID:
    GOOGLE_CLIENT_ID = GOOGLE_CLIENT_ID.strip()


# ============================================================
# MODEL CONFIG
# ============================================================

GEMINI_MODEL = (
    "gemini-2.5-flash-lite"
)

EMBEDDING_MODEL = (
    "all-MiniLM-L6-v2"
)


# ============================================================
# PATHS
# ============================================================

UPLOADS_DIR = (
    BASE_DIR / "uploads"
)

DATA_DIR = (
    BASE_DIR / "data"
)

ANNUAL_REPORTS_DIR = (
    DATA_DIR / "annual_reports"
)

PARSED_REPORTS_DIR = (
    DATA_DIR / "parsed_reports"
)

EMBEDDINGS_DIR = (
    DATA_DIR / "embeddings"
)

CHROMA_DB_DIR = (
    DATA_DIR / "chroma_db"
)

AI_OUTPUTS_DIR = (
    DATA_DIR / "ai_outputs"
)

AUTH_DB_PATH = (
    DATA_DIR / "auth.db"
)


# ============================================================
# CREATE DIRECTORIES
# ============================================================

UPLOADS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

DATA_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

ANNUAL_REPORTS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

PARSED_REPORTS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

EMBEDDINGS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

CHROMA_DB_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

AI_OUTPUTS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


# ============================================================
# REQUEST HEADERS
# ============================================================

BASE_HEADERS = {

    "User-Agent": (
        "Mozilla/5.0 "
        "(Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 "
        "(KHTML, like Gecko) "
        "Chrome/124.0.0.0 "
        "Safari/537.36"
    ),

    "Accept-Language":
        "en-US,en;q=0.9",

    "Accept":
        "text/html,"
        "application/xhtml+xml,"
        "application/xml;q=0.9,"
        "image/webp,*/*;q=0.8",
}


# ============================================================
# RAG CONFIG
# ============================================================

TOP_K_RESULTS = 5

MAX_CONTEXT_LENGTH = 18000

CHUNK_SIZE = 800

CHUNK_OVERLAP = 150


# ============================================================
# PDF PARSER CONFIG
# ============================================================

MAX_PDF_PAGES = 1000


# ============================================================
# AI ANALYZER CONFIG
# ============================================================

AVAILABLE_SECTIONS = [

    "mdna",

    "financial_statements",

    "notes_to_accounts",

    "risk_factors",

    "corporate_governance",

    "shareholding_pattern",

    "related_party_transactions",

    "segment_reporting",
]


# ============================================================
# SECTION DISPLAY NAMES
# ============================================================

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
}
