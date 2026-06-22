# Quantix Financial Terminal

An institutional-grade financial terminal providing real-time stock screening, market data feeds, and AI-powered report analysis. 

## Key Features

1. **Real-Time Stock Screener**: Advanced natural language parser for multi-condition screening, scanning thousands of companies using live fundamental metrics.
2. **Market Data Feed**: Reliable data ingestion pipeline powered by the Upstox API, with robust Redis caching.
3. **Annual Report Analysis (RAG)**: Automated ingestion and section classification (e.g., MD&A, Financial Statements) of BSE-sourced PDF reports, stored in ChromaDB and accessible via a specialized RAG chatbot.
4. **Dynamic AI Dashboards**: Rich data visualization and structured AI insights to give you actionable perspectives on any stock.

## Architecture

- **Frontend**: React, Vite, TailwindCSS, Framer Motion
- **Backend**: Flask (Python 3.10+), SQLAlchemy
- **Database**: PostgreSQL (Quantix DB), SQLite (Auth)
- **Caching**: Redis
- **Vector DB**: ChromaDB
- **AI Models**: Google Gemini (via `google-generativeai`)

## Setup Instructions

### Prerequisites

Ensure you have the following installed on your local machine:
- **Node.js** (v18 or higher)
- **Python** 3.10+
- **PostgreSQL** (running on default port 5432)
- **Redis** (running on default port 6379)

### Environment Variables

Before starting the application, copy the example environment file and configure your API keys:

```bash
cp .env.example .env
```

Ensure `.env` contains:
- `GEMINI_API_KEY`: Required for AI Parsing and RAG Chatbot.
- `UPSTOX_*` keys: Required for live market data and screener scanning.
- `DATABASE_URL` & `REDIS_URL`: Verify these match your local Postgres and Redis setups.

### Initial Setup

1. **Setup the backend:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env .env
```

2. **Setup the frontend:**
```bash
cd frontend
npm install
```

### Running the Application

You can use the provided startup script to launch both the frontend and backend servers simultaneously:

```bash
./start.sh
```

- Frontend will be accessible at `http://localhost:5173` (default Vite port)
- Backend will be running at `http://localhost:5000`

## Data Persistence
- Postgres and Redis data are managed natively by your local database services.
- Vector embeddings and uploads are persisted locally in `backend/data` and `backend/uploads`.

## License
MIT License
# Quantix
# Quantix
# Quantix
