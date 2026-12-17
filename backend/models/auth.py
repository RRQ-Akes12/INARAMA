"""Pydantic models — auth."""

from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserPublic(BaseModel):
    id: str
    name: str
    email: str
    role: str  # "admin" | "opd"
    opd_id: str | None = None
    opd_name: str | None = None


class LoginResponse(BaseModel):
    user: UserPublic
