import re
from datetime import datetime, timezone

from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash
from sqlalchemy.exc import IntegrityError

from config import SECRET_KEY
from core.database import SessionLocal
from models.orm import User

AUTH_TOKEN_SALT = "financial-analyser-auth"
AUTH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7


class AuthService:
    def __init__(self):
        self.serializer = URLSafeTimedSerializer(SECRET_KEY)

    def _normalize_email(self, email):
        return (email or "").strip().lower()

    def _user_to_dict(self, user: User):
        if user is None:
            return None

        return {
            "id": str(user.id),
            "email": user.email,
            "first_name": user.first_name or "",
            "last_name": user.last_name or "",
            "name": f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email,
            "picture": user.picture,
            "provider": user.provider,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        }

    def create_user(self, first_name, last_name, email, password):
        normalized_email = self._normalize_email(email)
        if not normalized_email:
            raise ValueError("Email is required.")

        if len(password or "") < 8:
            raise ValueError("Password must be at least 8 characters long.")

        first_name = (first_name or "").strip()
        last_name = (last_name or "").strip()

        if not first_name:
            raise ValueError("First name is required.")

        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", normalized_email):
            raise ValueError("Enter a valid email address.")

        try:
            with SessionLocal() as db:
                new_user = User(
                    email=normalized_email,
                    password_hash=generate_password_hash(password),
                    first_name=first_name,
                    last_name=last_name,
                    provider='local'
                )
                db.add(new_user)
                db.commit()
                db.refresh(new_user)
                return self._user_to_dict(new_user)
        except IntegrityError:
            raise ValueError("An account with this email already exists.")

    def authenticate_user(self, email, password):
        normalized_email = self._normalize_email(email)
        with SessionLocal() as db:
            user = db.query(User).filter(User.email == normalized_email).first()

            if user is None or not user.password_hash:
                return None

            if not check_password_hash(user.password_hash, password or ""):
                return None

            return self._user_to_dict(user)

    def get_user_by_id(self, user_id):
        with SessionLocal() as db:
            user = db.query(User).filter(User.id == user_id).first()
            return self._user_to_dict(user)

    def get_or_create_google_user(
        self,
        email,
        google_sub,
        first_name="",
        last_name="",
        picture=None,
    ):
        normalized_email = self._normalize_email(email)

        with SessionLocal() as db:
            existing_user = db.query(User).filter(
                (User.email == normalized_email) | (User.google_sub == google_sub)
            ).first()

            if existing_user:
                existing_user.first_name = first_name
                existing_user.last_name = last_name
                existing_user.picture = picture
                existing_user.google_sub = google_sub
                existing_user.provider = 'google'
                db.commit()
                db.refresh(existing_user)
                return self._user_to_dict(existing_user)

            new_user = User(
                email=normalized_email,
                first_name=first_name,
                last_name=last_name,
                picture=picture,
                google_sub=google_sub,
                provider='google'
            )
            db.add(new_user)
            db.commit()
            db.refresh(new_user)
            return self._user_to_dict(new_user)

    def create_token(self, user_id):
        return self.serializer.dumps({"user_id": str(user_id)}, salt=AUTH_TOKEN_SALT)

    def verify_token(self, token):
        try:
            payload = self.serializer.loads(
                token,
                salt=AUTH_TOKEN_SALT,
                max_age=AUTH_TOKEN_MAX_AGE,
            )
        except (BadSignature, SignatureExpired):
            return None

        return self.get_user_by_id(payload.get("user_id"))
