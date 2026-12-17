"""Cookie-session auth: bcrypt hashing, JWT session cookie, FastAPI dependencies.

Roles: "admin" (Admin Pengelola — full access) and "opd" (Petugas OPD — only
complaints assigned to their own OPD). The principal is re-derived from the
database on every request (never from baked token claims), so a deactivated
account or changed role takes effect immediately.
"""

import os
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException
from fastapi.param_functions import Cookie
from passlib.context import CryptContext

from lib.db import db

SESSION_COOKIE = "inarama_session"
SESSION_TTL_SECONDS = 7 * 24 * 3600

# Dev fallback keeps the pod usable without extra config; hosting sets APP_JWT_SECRET.
_SECRET = os.environ.get("APP_JWT_SECRET", "inarama-dev-secret-change-in-hosting")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return pwd_context.verify(password, password_hash)
    except Exception:
        return False


def create_session_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": user_id, "iat": now, "exp": now + timedelta(seconds=SESSION_TTL_SECONDS)}
    return jwt.encode(payload, _SECRET, algorithm="HS256")


def _principal_from_doc(user: dict) -> dict:
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "opd_id": user.get("opd_id"),
    }


async def get_current_user(
    session_cookie: str | None = Cookie(default=None, alias=SESSION_COOKIE),
) -> dict:
    """Dependency: builds the principal from the session cookie + DB lookup. Fail-closed."""
    if not session_cookie:
        raise HTTPException(status_code=401, detail="Sesi tidak ditemukan. Silakan masuk.")
    try:
        payload = jwt.decode(session_cookie, _SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Sesi tidak valid atau kedaluwarsa.")
    user = await db.users.find_one({"id": payload.get("sub")})
    if not user or not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Akun tidak aktif.")
    return _principal_from_doc(user)


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    """Dependency: admin-only routes. OPD caller gets 403 (the route itself is known)."""
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya Admin Pengelola yang berhak.")
    return user


def new_id() -> str:
    return str(uuid.uuid4())
