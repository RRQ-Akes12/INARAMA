"""Router: /api/complaints — manajemen pengaduan dengan isolasi data per role.

- Admin: melihat semua pengaduan, melakukan disposisi ke OPD.
- OPD: hanya pengaduan dengan assigned_opd_id == opd miliknya; pengaduan orang
  lain tidak terlihat (404, bukan 403 — tidak membocorkan keberadaan).
"""

import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from lib.audit import log_activity
from lib.auth import get_current_user, require_admin
from lib.constants import FOLLOWUP_STATUSES
from lib.db import db
from lib.dates import as_utc
from lib.whatsapp_service import send_outgoing
from models.complaint import (
    AssignRequest,
    Complaint,
    ComplaintDetail,
    ComplaintListResponse,
    FollowUpRequest,
    TicketResponse,
    TimelineEntry,
)

router = APIRouter()

TS_FIELDS = ("created_at", "updated_at", "finished_at")


def scope_filter(user: dict) -> dict:
    """Filter visibilitas wajib untuk SEMUA query pengaduan (enforcement di data layer)."""
    if user["role"] == "admin":
        return {}
    return {"assigned_opd_id": user["opd_id"]}


def _norm(doc: dict, *extra_fields: str) -> dict:
    out = dict(doc)
    for f in (*TS_FIELDS, *extra_fields):
        if isinstance(out.get(f), datetime):
            out[f] = as_utc(out[f])
    return out


async def _detail(complaint: dict, scope: dict) -> ComplaintDetail:
    doc = _norm(complaint)
    media = [
        m
        async for m in db.complaint_media.find({"complaint_id": complaint["id"]}).sort("created_at", 1)
    ]
    updates = [
        u
        async for u in db.complaint_updates.find({"complaint_id": complaint["id"]}).sort("at", 1)
    ]
    doc["media"] = [_norm(m) for m in media]
    doc["updates"] = [_norm(u, "at") for u in updates]
    return ComplaintDetail(**doc)


@router.get("/my-updates", response_model=list[TimelineEntry])
async def my_updates(user: dict = Depends(get_current_user)):
    """Riwayat tindak lanjut OPD miliknya (untuk halaman Riwayat OPD)."""
    scope = scope_filter(user)
    mine = [
        c
        async for c in db.complaints.find(
            scope, {"id": 1, "ticket": 1, "updated_at": 1}
        ).sort("updated_at", -1).to_list(500)
    ]
    ticket_by_id = {c["id"]: c["ticket"] for c in mine}
    entries: list[TimelineEntry] = []
    async for u in db.complaint_updates.find(
        {"complaint_id": {"$in": list(ticket_by_id.keys())}}
    ).sort("at", -1).to_list(200):
        u = _norm(u, "at")
        u["ticket"] = ticket_by_id.get(u["complaint_id"])
        entries.append(TimelineEntry(**u))
    return entries


@router.get("", response_model=ComplaintListResponse)
async def list_complaints(
    user: dict = Depends(get_current_user),
    status: str | None = None,
    category: str | None = None,
    opd_id: str | None = None,
    q: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
):
    query = scope_filter(user)
    if user["role"] != "admin" and opd_id:
        pass  # OPD tidak boleh memfilter opd_id — scope tetap pada OPD-nya sendiri
    if user["role"] == "admin" and opd_id:
        query["assigned_opd_id"] = opd_id
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if q:
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        query["$or"] = [
            {"ticket": rx},
            {"sender_name": rx},
            {"sender_phone": rx},
            {"message": rx},
        ]
    total = await db.complaints.count_documents(query)
    docs = (
        await db.complaints.find(query)
        .sort("created_at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(page_size)
    )
    return ComplaintListResponse(
        items=[Complaint(**_norm(d)) for d in docs],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{complaint_id}", response_model=ComplaintDetail)
async def get_complaint(complaint_id: str, user: dict = Depends(get_current_user)):
    doc = await db.complaints.find_one({"id": complaint_id, **scope_filter(user)})
    if not doc:
        raise HTTPException(status_code=404, detail="Pengaduan tidak ditemukan.")
    return await _detail(doc, scope_filter(user))


@router.post("/{complaint_id}/assign", response_model=TicketResponse)
async def assign_complaint(
    complaint_id: str, body: AssignRequest, user: dict = Depends(require_admin)
):
    """Disposisi: admin menugaskan pengaduan ke sebuah OPD (hanya admin)."""
    complaint = await db.complaints.find_one({"id": complaint_id})
    if not complaint:
        raise HTTPException(status_code=404, detail="Pengaduan tidak ditemukan.")
    if body.opd_id == complaint.get("assigned_opd_id") and complaint.get("status") != "Baru":
        pass  # re-disposisi ke OPD sama tetap diperbolehkan (ubah prioritas/catatan)
    opd = await db.opds.find_one({"id": body.opd_id})
    if not opd:
        raise HTTPException(status_code=404, detail="OPD tidak ditemukan.")
    if not opd.get("is_active", True):
        raise HTTPException(status_code=400, detail="OPD dalam status nonaktif.")
    now = datetime.now(timezone.utc)
    await db.complaints.update_one(
        {"id": complaint_id},
        {
            "$set": {
                "assigned_opd_id": opd["id"],
                "assigned_opd_name": opd["name"],
                "priority": body.priority,
                "status": "Ditugaskan",
                "updated_at": now,
                "assigned_at": now,
                "assigned_by": user["name"],
                "assign_note": body.note,
            }
        },
    )
    await db.complaint_assignments.insert_one(
        {
            "id": str(__import__("uuid").uuid4()),
            "complaint_id": complaint_id,
            "opd_id": opd["id"],
            "opd_name": opd["name"],
            "priority": body.priority,
            "note": body.note,
            "assigned_by_name": user["name"],
            "assigned_by_role": user["role"],
            "at": now,
        }
    )
    await db.complaint_updates.insert_one(
        {
            "id": str(__import__("uuid").uuid4()),
            "complaint_id": complaint_id,
            "at": now,
            "actor_name": user["name"],
            "actor_role": user["role"],
            "type": "disposisi",
            "status": "Ditugaskan",
            "note": body.note or f"Disposisi ke {opd['name']} (prioritas {body.priority})",
        }
    )
    await log_activity(
        user, "disposisi", f"{complaint['ticket']} → {opd['name']} (prioritas {body.priority})"
    )
    await send_outgoing(
        complaint["sender_phone"],
        complaint["sender_name"],
        (
            f"Pembaruan tiket {complaint['ticket']}:\n"
            f"Pengaduan Anda telah ditugaskan ke {opd['name']}.\n"
            f"Prioritas: {body.priority}. Progres akan kami kabarkan."
        ),
        complaint["ticket"],
    )
    return TicketResponse(ticket=complaint["ticket"])


@router.post("/{complaint_id}/updates", response_model=TicketResponse)
async def add_update(
    complaint_id: str, body: FollowUpRequest, user: dict = Depends(get_current_user)
):
    """Tindak lanjut: OPD memperbarui pengaduan miliknya; admin boleh menolak (Ditolak)."""
    complaint = await db.complaints.find_one(
        {"id": complaint_id, **scope_filter(user)}
    )
    if not complaint:
        raise HTTPException(status_code=404, detail="Pengaduan tidak ditemukan.")
    if body.status not in FOLLOWUP_STATUSES:
        raise HTTPException(status_code=422, detail="Status tidak valid.")
    if user["role"] == "opd":
        if complaint["status"] == "Baru":
            raise HTTPException(
                status_code=403, detail="Pengaduan belum didisposisikan ke OPD Anda."
            )
        allowed = {"Dalam Proses", "Selesai"}
        if body.status not in allowed:
            raise HTTPException(status_code=403, detail="Status tidak diizinkan untuk OPD.")
    if complaint["status"] == body.status and not (body.note or "").strip():
        raise HTTPException(status_code=400, detail="Status tidak berubah — isi catatan tindak lanjut.")
    now = datetime.now(timezone.utc)
    update_set: dict = {"status": body.status, "updated_at": now}
    entry_type = "tindak_lanjut"
    if body.status == "Selesai":
        entry_type = "selesai"
        if complaint["status"] != "Selesai":
            update_set["finished_at"] = now
            update_set["resolved_hours"] = round(
                (now - complaint["created_at"].replace(tzinfo=timezone.utc)).total_seconds() / 3600, 1
            )
    elif body.status == "Ditolak":
        entry_type = "ditolak"
        if complaint["status"] != "Ditolak":
            update_set["finished_at"] = now
    await db.complaints.update_one({"id": complaint_id}, {"$set": update_set})
    await db.complaint_updates.insert_one(
        {
            "id": str(__import__("uuid").uuid4()),
            "complaint_id": complaint_id,
            "at": now,
            "actor_name": user["name"],
            "actor_role": user["role"],
            "type": entry_type,
            "status": body.status,
            "note": body.note,
        }
    )
    if body.proof_url:
        await db.complaint_media.insert_one(
            {
                "id": str(__import__("uuid").uuid4()),
                "complaint_id": complaint_id,
                "type": "image",
                "url": body.proof_url,
                "caption": f"Bukti tindak lanjut — {user['name']}",
                "created_at": now,
            }
        )
        await db.complaints.update_one(
            {"id": complaint_id, "media_preview": None},
            {"$set": {"media_preview": body.proof_url, "media_count": 1}},
        )
    await log_activity(
        user, "update_status", f"{complaint['ticket']} → {body.status}" + (f": {body.note}" if body.note else "")
    )
    await send_outgoing(
        complaint["sender_phone"],
        complaint["sender_name"],
        (
            f"Pembaruan tiket {complaint['ticket']}:\n"
            f"Status: {body.status}\n"
            + (f"Catatan: {body.note}\n" if body.note else "")
            + "Terima kasih telah melapor ke INARAMA."
        ),
        complaint["ticket"],
    )
    return TicketResponse(ticket=complaint["ticket"])
