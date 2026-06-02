# Tech Stack Analysis: Rationale and Comparisons

This document provides a detailed breakdown of the core technologies chosen for the **Quantix** platform, comparing them against industry alternatives to justify their inclusion in the architecture.

---

## 1. Backend Framework: Flask vs. FastAPI vs. Django

Quantix utilizes **Flask** for its core API services.

### Comparison Table
| Feature | Flask (Selected) | FastAPI | Django |
| :--- | :--- | :--- | :--- |
| **Philosophy** | Micro-framework (Unopinionated) | Modern, Async-first (Unopinionated) | Full-stack, "Batteries Included" |
| **Speed / Overhead** | Very Low | Minimal | High |
| **Async Support** | Extensible (via WSGI/ASGI) | Native (async/await) | Native (since 3.0) |
| **ORM / DB Layer** | Independent (SQLAlchemy) | Independent (SQLAlchemy/Tortoise) | Integrated (Django ORM) |
| **Ease of Customization**| Maximum | High | Low (Highly opinionated) |

### Rationale: Why Flask is Chosen
1. **Lightweight Orchestration**: Quantix is primarily an AI-driven and data-syncing terminal. The backend orchestrates custom logic (PDF parsing, RAG query loops, and technical calculations) rather than serving classic relational pages. Flask introduces near-zero overhead.
2. **Integration with Python Ecosystem**: Flask plays well with complex data science pipelines like NumPy, pandas, PyPDF2, and ChromaDB client integrations without forcing specific folder architectures.
3. **Decoupled Database Operations**: Unlike Django's heavy ORM, Flask allows us to use SQLAlchemy explicitly, which lets us write fine-grained raw queries and custom transaction boundaries essential for concurrent screener execution.

---

## 2. Frontend Framework: React vs. Vue vs. Svelte

Quantix uses **React (Vite-powered)** for its single-page application.

### Comparison Table
| Feature | React (Selected) | Vue | Svelte |
| :--- | :--- | :--- | :--- |
| **Ecosystem Size** | Colossal (largest library selection) | Large | Medium |
| **State Management** | Flexible (Context, Redux, Zustand) | Opinionated (Pinia) | Built-in stores |
| **Rendering Concept** | Virtual DOM | Virtual DOM | Direct compile to DOM |
| **Animation Libraries** | Framer Motion, React Spring | Built-in transition wrappers | Built-in motion modules |
| **Vite Tooling** | Excellent integration | Native | Excellent |

### Rationale: Why React is Chosen
1. **Animation Ecosystem (Framer Motion)**: Implementing the complex 3D cosmic scroll-linked intro requires precise control over page transforms, scroll tracking, and frame rate. Framer Motion is the most robust library for linking React component states to hardware-accelerated CSS properties.
2. **Dynamic Contexts**: The platform manages active company selection, document tabs, chat contexts, and authentication tokens concurrently. React's state management via `Context` hooks manages this complex tree cleanly.
3. **Vite Tooling Support**: React + Vite offers hot module replacement (HMR) speeds that are sub-millisecond, which is crucial when tweaking Canvas rendering and CSS styling.

---

## 3. Database Layer: PostgreSQL vs. MySQL vs. MongoDB

Quantix utilizes **PostgreSQL** as its core relational store.

### Comparison Table
| Feature | PostgreSQL (Selected) | MySQL | MongoDB |
| :--- | :--- | :--- | :--- |
| **Database Paradigm** | Object-Relational (SQL) | Relational (SQL) | Document-oriented (NoSQL) |
| **JSON Support** | Native `JSONB` (Indexed queryable JSON)| Basic JSON columns | Native BSON |
| **ACID Compliance** | Strict | Strict (with InnoDB) | Eventual/Configurable |
| **Complex Joins** | Exceptionally Fast | Moderate | Slow/Unsupported (requires aggregation) |
| **Concurrency Model**| MVCC (Multi-Version Concurrency Control) | Lock-based | Document-level locks |

### Rationale: Why PostgreSQL is Chosen
1. **Hybrid Data Structures**: Quantix needs to store highly structured financial metrics (company profile, year, ticker) alongside variable, unstructured layouts parsed from PDFs. Postgres's `JSONB` data type allows us to index and query document metadata without abandoning strict relational constraints.
2. **Relational Operations for Stock Screeners**: Comparing moving averages, price history records, and PE ratios requires complex joins over thousands of stocks. MySQL suffers under highly complex analytical queries compared to Postgres's advanced query planner.
3. **Future Extension (pgvector)**: If we want to co-locate our vector search embeddings alongside our core database table files instead of hosting a separate database, Postgres can support vector storage natively via `pgvector`.

---

## 4. Vector Database: ChromaDB vs. Pinecone vs. Milvus

Quantix utilizes **ChromaDB** for vector indexing and semantic retrieval (RAG).

### Comparison Table
| Feature | ChromaDB (Selected) | Pinecone | Milvus / Qdrant |
| :--- | :--- | :--- | :--- |
| **Hosting Model** | Local / Embedded / Self-hosted | Managed Cloud-only | Distributed / Self-hosted |
| **Setup Overhead** | Near Zero (Python library) | Moderate (Cloud API keys) | High (requires cluster config) |
| **Development Cost** | $0 (Open Source) | Usage-based | $0 (Open Source) |
| **Metadata Filtering**| Yes | Yes | Yes |

### Rationale: Why ChromaDB is Chosen
1. **Zero Infrastructure Cost & Local Privacy**: Annual reports are highly confidential during parsing. ChromaDB runs embedded inside the local application container or virtual environment, meaning raw vectors and metadata do not need to cross public networks to third-party databases like Pinecone.
2. **Lightweight Python Client**: It loads in-process or as a single container, allowing instant integration during testing without configuring complex cloud networks or paying monthly subscription bills.
3. **Rich Metadata Support**: Allows the system to restrict chatbot queries on the fly (e.g. searching only under the "Balance Sheet" section of "Tata Motors" for the year "2025") by passing filter dictionaries directly to the query API.

---

## 5. In-Memory Store: Redis vs. Memcached

Quantix utilizes **Redis** for caching and fallbacks.

### Comparison Table
| Feature | Redis (Selected) | Memcached |
| :--- | :--- | :--- |
| **Data Structures** | Strings, Lists, Hashes, Sets, Sorted Sets | Strings only |
| **Persistence** | Yes (RDB & AOF snapshots) | No (Purely volatile) |
| **Replication** | Yes (Primary-replica) | No |
| **Use Cases** | Caching, Message Queues, Session Store | Basic Cache |

### Rationale: Why Redis is Chosen
1. **Advanced Query Cache**: Stock screening output matches sorted lists of stocks based on technical values. Redis's support for Sorted Sets (`ZSET`) allows us to store and sort stock ranks in-memory.
2. **Resilience & Caching Fallback**: If connection to the live Upstox data API drops, Redis stores cached prices as fallback data models so the front-end dashboard remains fully operational.
3. **Session Store & Rate Limiting**: Redis is the industry standard for tracking authenticated API access states and enforcing rate limits on user queries.

---

## 6. Styling: Tailwind CSS vs. Vanilla CSS Modules

Quantix utilizes **Tailwind CSS** for layout.

### Comparison Table
| Feature | Tailwind CSS (Selected) | CSS Modules / Vanilla CSS |
| :--- | :--- | :--- |
| **Development Speed** | High (Inline utility classes) | Moderate (context switching to styles.css) |
| **Bundle Size** | Minimal (purges unused utility tags) | Large |
| **Consistency** | High (Predefined spacing/color tokens) | Low (prone to styling drift) |
| **Component Vibe** | Utility-first | Class-first |

### Rationale: Why Tailwind CSS is Chosen
1. **Utility-First Speed**: Speed is essential when iterating on premium dark-mode panels and complex glassmorphic grids. Utility classes allow styling directly inside the JS structure without jumping files.
2. **Glassmorphism Built-in Utilities**: Tailwind's modern backdrop filters (`backdrop-blur-xl`, `border-white/10`) make creating glowing glass overlays extremely fast and clean.
3. **Responsive Grids**: Creating layouts that switch dynamically from a side-by-side split on desktop to a stacked view on mobile is accomplished via inline prefixes (`grid-cols-1 lg:grid-cols-2`).
