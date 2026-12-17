"""Pydantic models — complaints, media, timeline, assignments."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, Field

from lib.constants import FOLLOWUP_STATUSES, PRIORITIES


def _now() -> datetime:
    return datetime.now(timezone.utc)


class MediaItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str = "image"  # image | document
    url: str
    caption: str | None = None
    created_at: datetime = Field(default_factory=_now)


class TimelineEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    complaint_id: str | None = None
    ticket: str | None = None  # filled on my-updates joins, empty on detail
    at: datetime
    actor_name: str
    actor_role: str
    type: str  # masuk | disposisi | tindak_lanjut | selesai | ditolak
    status: str | None = None
    note: str | None = None


class Complaint(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticket: str
    source: str = "whatsapp"  # whatsapp | simulasi
    sender_name: str
    sender_phone: str
    category: str
    kecamatan: str = ""
    location_note: str | None = None
    message: str
    status: str = "Baru"
    priority: str = "Sedang"
    assigned_opd_id: str | None = None
    assigned_opd_name: str | None = None
    media_count: int = 0
    media_preview: str | None = None
    created_at: datetime
    updated_at: datetime
    finished_at: datetime | None = None
    resolved_hours: float | None = None


class ComplaintDetail(Complaint):
    media: list[MediaItem] = []
    updates: list[TimelineEntry] = []


class ComplaintListResponse(BaseModel):
    items: list[Complaint]
    total: int
    page: int
    page_size: int


class AssignRequest(BaseModel):
    opd_id: str
    priority: str = "Sedang"
    note: str | None = None


class FollowUpRequest(BaseModel):
    status: str  # Dalam Proses | Selesai | Ditolak
    note: str | None = None
    proof_url: str | None = None  # URL bukti foto penanganan


class TicketResponse(BaseModel):
    ticket: str
