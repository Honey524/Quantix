import requests

from flask import Blueprint, g, jsonify, request

from config import GOOGLE_CLIENT_ID
from services.auth_service import AuthService


auth_bp = Blueprint("auth", __name__)
auth_service = AuthService()


def get_bearer_token():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None

    return auth_header.split(" ", 1)[1].strip()


def require_auth_user():
    token = get_bearer_token()
    if not token:
        return None

    return auth_service.verify_token(token)


def build_auth_response(user):
    return jsonify(
        {
            "available": True,
            "token": auth_service.create_token(user["id"]),
            "user": user,
        }
    )


def verify_google_credential(credential):
    response = requests.get(
        "https://oauth2.googleapis.com/tokeninfo",
        params={"id_token": credential},
        timeout=10,
    )
    response.raise_for_status()
    payload = response.json()

    if GOOGLE_CLIENT_ID and payload.get("aud") != GOOGLE_CLIENT_ID:
        raise ValueError("Google client ID mismatch.")

    if payload.get("email_verified") not in ("true", True):
        raise ValueError("Google account email is not verified.")

    return payload





@auth_bp.route("/auth/register", methods=["POST"])
def register():
    try:
        payload = request.get_json(silent=True) or {}
        user = auth_service.create_user(
            first_name=payload.get("first_name"),
            last_name=payload.get("last_name"),
            email=payload.get("email"),
            password=payload.get("password"),
        )
        return build_auth_response(user), 201
    except ValueError as error:
        return jsonify({"available": False, "error": str(error)}), 400
    except Exception as error:
        return jsonify({"available": False, "error": str(error)}), 500


@auth_bp.route("/auth/login", methods=["POST"])
def login():
    try:
        payload = request.get_json(silent=True) or {}
        user = auth_service.authenticate_user(
            payload.get("email"),
            payload.get("password"),
        )

        if not user:
            return jsonify({"available": False, "error": "Invalid email or password."}), 401

        return build_auth_response(user)
    except Exception as error:
        return jsonify({"available": False, "error": str(error)}), 500


@auth_bp.route("/auth/google", methods=["POST"])
def google_login():
    try:
        payload = request.get_json(silent=True) or {}
        credential = (payload.get("credential") or "").strip()

        if not credential:
            return jsonify({"available": False, "error": "Google credential is required."}), 400

        google_payload = verify_google_credential(credential)
        user = auth_service.get_or_create_google_user(
            email=google_payload.get("email"),
            google_sub=google_payload.get("sub"),
            first_name=google_payload.get("given_name", ""),
            last_name=google_payload.get("family_name", ""),
            picture=google_payload.get("picture"),
        )

        return build_auth_response(user)
    except ValueError as error:
        return jsonify({"available": False, "error": str(error)}), 400
    except requests.RequestException:
        return jsonify({"available": False, "error": "Unable to verify Google sign-in right now."}), 502
    except Exception as error:
        return jsonify({"available": False, "error": str(error)}), 500


@auth_bp.route("/auth/me", methods=["GET"])
def get_me():
    if not g.current_user:
        return jsonify({"available": False, "error": "Unauthorized"}), 401

    return jsonify({"available": True, "user": g.current_user})


@auth_bp.route("/auth/logout", methods=["POST"])
def logout():
    return jsonify({"available": True, "message": "Logged out"})
