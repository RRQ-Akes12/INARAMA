"""Pydantic models — WhatsApp messages, contacts, webhook log, simulation."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, Field


def _now() -> datetime:
    return datetime.now(timezone.utc)


class WaMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    direction: str  # masuk | keluar
    wa_id: str
    contact_name: str
    type: str = "text"  # text | image | document | system
    body: str
    media_url: str | None = None
    ticket: str | None = None
    status: str = "diterima"  # diterima | terkirim | simulasi | gagal
    created_at: datetime = Field(default_factory=_now)


class WaContact(BaseModel):
    wa_id: str
    name: str
    last_message: str
    last_at: datetime
    total: int


class WebhookLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    at: datetime
    source: str  # webhook | simulasi
    payload_id: str | None = None
    messages: int = 0
    http_status: int = 200
    processing_ms: int = 0
    tickets: list[str] = []
    error: str | None = None


class SimulateRequest(BaseModel):
    sender_name: str
    phone: str
    category: str = "auto"  # "auto" = deteksi dari isi pesan
    kecamatan: str = ""
    message: str
    media_url: str | None = None


class SimulateResponse(BaseModel):
    ticket: str | None
    received: bool = True


class WebhookAck(BaseModel):
    received: bool = True
