"""Router: /api/auth — login, logout, me. Cookie httpOnly (bukan token di JSON)."""

from fastapi import APIRouter, Depends, HTTPException, Response

from lib.auth import (
    SESSION_COOKIE,
    SESSION_TTL_SECONDS,
    create_session_token,
    get_current_user,
    hash_password,
    verify_password,
)
from lib.db import db
from lib.audit import log_activity
from models.auth import LoginRequest, LoginResponse, UserPublic

router = APIRouter()


async def _user_public(user_doc: dict) -> UserPublic:
    opd_name = None
    if user_doc.get("opd_id"):
        opd = await db.opds.find_one({"id": user_doc["opd_id"]})
        opd_name = opd["name"] if opd else None
    return UserPublic(
        id=user_doc["id"],
        name=user_doc["name"],
        email=user_doc["email"],
        role=user_doc["role"],
        opd_id=user_doc.get("opd_id"),
        opd_name=opd_name,
    )


@router.post("/login", response_model=LoginResponse)
async def login(body: LoginRequest, response: Response):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Email atau kata sandi salah.")
    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Akun dinonaktifkan. Hubungi Admin Pengelola.")
    response.set_cookie(
        key=SESSION_COOKIE,
        value=create_session_token(user["id"]),
        httponly=True,
        samesite="lax",
        path="/",
        max_age=SESSION_TTL_SECONDS,
    )
    await log_activity({"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}, "login", f"Masuk sebagai {user['role']}")
    return LoginResponse(user=await _user_public(user))


@router.post("/logout", status_code=204)
async def logout(response: Response):
    response.delete_cookie(key=SESSION_COOKIE, path="/")
    return None


@router.get("/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    doc = await db.users.find_one({"id": user["id"]})
    if not doc:
        raise HTTPException(status_code=401, detail="Sesi tidak valid.")
    return await _user_public(doc)
