# Quantix System Architecture & Workflow Walkthrough

Quantix is a state-of-the-art institutional-grade financial analysis terminal. It combines dense vector retrieval (RAG), semantic natural language query parsing, structured PDF ingestion, and live stock market analytics into a single unified workspace.

---

## 1. System Architecture Overview

```mermaid
graph TD
    %% Frontend Layer
    subgraph Frontend [Vite + React SPA]
        A[3D Cosmic Canvas Intro] --> B[Interactive Dashboard]
        B --> C[Workspace / PDF Viewer]
        B --> D[Stock Screener UI]
        B --> E[RAG Chat Interface]
      style A fill:#3b0764,stroke:#a855f7,stroke-width:2px,color:#fff
      style B fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#fff
    end

    %% API Layer
    subgraph API_Layer [Flask Backend API]
        F[Auth Service]
        G[Screener Service]
        H[RAG & Chat Service]
        I[PDF Parser & Classifier]
      style API_Layer fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#fff
    end

    %% Data & State Layer
    subgraph Data_Storage [Data & Storage Layer]
        J[(PostgreSQL DB)]
        K[(Redis Cache)]
        L[(ChromaDB Vector Store)]
        M[Local Filings Directory]
      style Data_Storage fill:#1c1917,stroke:#a8a29e,stroke-width:2px,color:#fff
    end

    %% External Systems
    subgraph External_APIs [Third Party API Services]
        N[Upstox Market Data Feed]
        O[Google Gemini AI / Embedding API]
      style External_APIs fill:#14532d,stroke:#22c55e,stroke-width:2px,color:#fff
    end

    %% Connections
    C -->|Upload PDF / Query API| I
    E -->|Ask PDF Questions| H
    D -->|Screening Queries| G
    
    I -->|Store Metadatas| J
    I -->|Chunk & Embed| O
    O -->|Dense Vectors| L
    
    H -->|Retrieve Similar Chunks| L
    H -->|Generate Response| O
    
    G -->|Get Stock Prices| K
    G -->|Fallbacks / Analytics| J
    G -->|Fetch Prices| N
```

---

## 2. Core Technologies & Stack Details

| Layer | Technology | Why It is Used | How It is Used |
| :--- | :--- | :--- | :--- |
| **Frontend Core** | **Vite + React 19** | Ultra-fast HMR dev builds and robust component-based state handling. | Coordinates client-side routing, user workspaces, authentication context, and chatbot interactions. |
| **User Interface** | **Tailwind CSS + Framer Motion** | Custom styles with glassmorphism and fine-grained, scroll-linked animations. | Powers layout transitions, custom dashboards, interactive menus, and the scroll-linked 3D rotations. |
| **Interactive Graphic**| **HTML5 Canvas API** | Render thousands of custom elements at 60 FPS without DOM bottlenecks. | Renders the 3D cosmic starfield and drifting nebulae on the intro screen using raw canvas drawing loops. |
| **Backend Core** | **Flask (Python)** | Minimalist, flexible web framework matching Python's rich AI and scientific compute libraries. | Serves HTTP REST endpoints, implements CORS configuration, handles user file uploads, and acts as the orchestration layer. |
| **Database** | **PostgreSQL + SQLAlchemy** | Industrial-grade relational store with ACID guarantees. | Tracks user auth accounts, company profiles, financial history metrics, report parsing states, and screener metadata. |
| **Vector DB** | **ChromaDB** | High-performance open-source vector store designed for semantic document lookup. | Indexes embedded PDF document chunks and performs Cosine/L2 similarity searches during chatbot workflows. |
| **In-Memory Store** | **Redis** | Super-fast cache to store volatile real-time stock feeds and screen results. | Implements live API query caching, rate limiting, and fallbacks to prevent hitting external API rate-limits. |
| **Parser Utility** | **PyPDF2 & Layout Engines** | Python utilities for byte-level extraction of PDF texts. | Extracts raw texts, identifies page breaks, and isolates individual structural sections. |
| **AI Orchestration** | **Google Gemini AI API** | State-of-the-art embedding generation and context window-aware text synthesis. | Generates 768/1536 dimensional dense vectors for text chunks, classifies report sections, and synthesizes answers for RAG. |

---

## 3. Step-by-Step Core Workflows

### A. Document Parsing, Layout Analysis & Semantic Classification
When a user uploads a PDF annual report, the system processes it to turn unstructured sheets into queryable sections.

```
[User Uploads PDF] ➔ [PyPDF2 extracts Raw Text] ➔ [Layout Analyzer finds Section boundaries] ➔ [Gemini classifies sections] ➔ [Metadata saved to PostgreSQL]
```

1. **Byte Ingestion**: Flask receives the uploaded file, generates a secure UUID, and writes the file locally.
2. **Text Page Ingestion**: `pdf_parser.py` loads the PDF, extracting raw text and identifying tables page-by-page.
3. **Chunking & Segmenting**: Text is split into overlapping windows to ensure semantic context isn't lost at split boundaries.
4. **Classification**: `section_classifier.py` runs a lightweight classification prompt against Gemini to determine the nature of the chunk (e.g., *Balance Sheet*, *MD&A*, *Risk Factors*, *Footnotes*).
5. **Relational Save**: PostgreSQL stores the resulting document record, marking structural indices for quick user navigation.

> **Real-World Example**: A financial analyst uploads Apple's 10-K filing. Instead of reading a 150-page PDF, the system extracts the "Management Discussion & Analysis" (MD&A) section and highlights the specific pages talking about supply-chain dependencies.

---

### B. Vectorization & Retrieval-Augmented Generation (RAG)
To chat with a document without hallucinating, the system uses a RAG pipeline.

```
[Query: "What is the debt?"] ➔ [Gemini Embeds query] ➔ [ChromaDB searches top-k vectors] ➔ [Prompt constructed with context] ➔ [Gemini synthesizes answer]
```

1. **Text Vectorization**: When the report is parsed, chunks are passed to `embedding_service.py` using Gemini's text embedding model to generate coordinates.
2. **Index Storage**: Coordinates are saved in ChromaDB alongside chunk metadata (company name, year, section name, page number).
3. **Semantic Querying**: The user asks, *"What was the R&D expenditure increase in 2025?"*.
4. **Embedding Lookup**: The search query is vectorized, and Chroma retrieves the top-k most similar text chunks based on vector distance.
5. **Context Ingestion**: `rag_service.py` merges the user's question with the retrieved chunks as context, creating a prompt:
   > *"Based ONLY on the following snippets from the 2025 Annual Report: [Snippet 1], [Snippet 2], answer the question: [User Query]"*
6. **Synthesis**: Gemini reads the prompt and outputs a grounded, factual answer citing the exact page numbers.

> **Real-World Example**: An auditor asks, *"Did the company capitalize any software costs in 2025?"*. Chroma finds a sentence on page 94 under "Accounting Policies" stating: *"We capitalized $12M of internal-use software development costs..."*. The chatbot reports this finding and links the auditor directly to page 94.

---

### C. Live Market Data Syncing & AI Screener Queries
Allows users to run complex query conditions across thousands of stocks concurrently.

```
[User Query: "Stocks above 50-EMA"] ➔ [AI translates to JSON Scan Logic] ➔ [Screener queries PostgreSQL & Upstox] ➔ [Result cached in Redis]
```

1. **Natural Language Parsing**: A user types: *"Find BSE stocks with PE ratio under 20 and trading above their 50-day Exponential Moving Average (EMA)"*.
2. **AI Logic Extraction**: `ai_parser.py` parses the query using Gemini, translating the sentence into structured JSON rules:
   ```json
   {
     "rules": [
       {"field": "pe_ratio", "operator": "lt", "value": 20},
       {"field": "price", "operator": "gt", "value": "ema_50"}
     ]
   }
   ```
3. **Data Retrieval**: `screener_service.py` fetches the fundamental ratios (PE, debt) from PostgreSQL, and grabs the recent closing price series from the Upstox API feed (`upstox_service.py`).
4. **Technical Calculation**: The system calculates the technical indicator (`indicator.py` computes the 50-EMA using closing price arrays).
5. **Caching & Delivery**: Results are cached in Redis to satisfy repeat queries instantly, and the matched stock symbols are returned to the UI dashboard.

> **Real-World Example**: A swing trader uses the terminal during market hours to locate companies showing momentum but valued conservatively. The system screens 3,000 listed entities, computes technical indicators, and filters the list down to 12 stocks in real time.

---

## 4. Real-World Business Value

1. **Investment Firms (Buy-side Research)**: Speeds up company vetting. Analysts parse filings, read risks, check moving averages, and execute screenings in a single workspace.
2. **Corporate Treasury**: Tracks industry competitor metrics and compiles risk comparisons.
3. **Financial Auditors**: Cross-references balance sheet assertions against previous footnotes using vector searches, verifying consistency without manual page-flipping.
