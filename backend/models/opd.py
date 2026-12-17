"""Pydantic models — OPD (Organisasi Perangkat Daerah)."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, EmailStr, Field


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Opd(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str
    name: str
    officer: str  # pejabat penanggung jawab
    email: EmailStr
    phone: str  # nomor WhatsApp resmi
    categories: list[str] = []
    is_active: bool = True
    created_at: datetime = Field(default_factory=_now)


class OpdCreate(BaseModel):
    code: str
    name: str
    officer: str
    email: EmailStr
    phone: str
    categories: list[str] = []
    password: str = Field(min_length=6)
    is_active: bool = True


class OpdUpdate(BaseModel):
    code: str | None = None
    name: str | None = None
    officer: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    categories: list[str] | None = None
    is_active: bool | None = None
    password: str | None = None  # blank = keep current password


class OpdListItem(Opd):
    total: int = 0
    selesai: int = 0
