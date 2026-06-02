from flask import Flask, jsonify, request, g
from flask_cors import CORS
from config import SECRET_KEY

# ============================================================
# ROUTES
# ============================================================

from routes.search_routes import (
    search_bp,
)

from routes.financial_routes import (
    financial_bp,
)

from routes.report_routes import (
    report_bp,
)

from routes.ai_routes import (
    ai_bp,
)

from routes.rag_routes import (
    rag_bp,
)

from routes.auth_routes import (
    auth_bp,
    require_auth_user,
)


# ============================================================
# CREATE APP
# ============================================================

def create_app():

    app = Flask(__name__)
    app.config["SECRET_KEY"] = SECRET_KEY

    # --------------------------------------------------------
    # CORS
    # --------------------------------------------------------

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": "*"
            }
        },
        allow_headers=["Content-Type", "Authorization"],
    )

    public_api_routes = {
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/google",
        "/api/screener/scan",
        "/api/screener/parse-query",
        "/api/search"
    }

    @app.before_request
    def require_api_auth():
        g.current_user = require_auth_user()

        if request.method == "OPTIONS":
            return None

        if not request.path.startswith("/api/"):
            return None

        if request.path in public_api_routes:
            return None

        if g.current_user:
            return None

        return jsonify(
            {
                "available": False,
                "error": "Unauthorized",
            }
        ), 401

    # --------------------------------------------------------
    # REGISTER BLUEPRINTS
    # --------------------------------------------------------

    app.register_blueprint(
        search_bp,
        url_prefix="/api",
    )

    app.register_blueprint(
        financial_bp,
        url_prefix="/api",
    )

    app.register_blueprint(
        report_bp,
        url_prefix="/api",
    )

    app.register_blueprint(
        ai_bp,
        url_prefix="/api",
    )

    app.register_blueprint(
        rag_bp,
        url_prefix="/api",
    )

    app.register_blueprint(
        auth_bp,
        url_prefix="/api",
    )

    # --------------------------------------------------------
    # ROOT ROUTE
    # --------------------------------------------------------

    @app.route("/")

    def home():

        return {
            "available": True,

            "message":
                "Quantix Financial Core API",

            "version": "1.0.0",

            "features": [
                "Annual Report Parsing",
                "Section Classification",
                "AI Financial Analysis",
                "Financial RAG Chatbot",
                "Chroma Vector Search",
            ],
        }

    # --------------------------------------------------------
    # API HEALTH CHECK
    # --------------------------------------------------------

    @app.route("/health")

    def health():

        return {
            "available": True,
            "status": "healthy",
        }

    return app


# ============================================================
# APP INSTANCE
# ============================================================

app = create_app()


# ============================================================
# RUN SERVER
# ============================================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False,
    )
