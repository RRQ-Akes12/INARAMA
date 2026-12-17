"""Router: /api/opds — kelola OPD (admin-only). Membuat OPD sekaligus membuat akun login OPD."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from lib.audit import log_activity
from lib.auth import hash_password, require_admin
from lib.db import db
from models.opd import Opd, OpdCreate, OpdListItem, OpdUpdate

router = APIRouter()


@router.get("", response_model=list[OpdListItem])
async def list_opds(_: dict = Depends(require_admin)):
    opds = await db.opds.find().sort("name", 1).to_list(500)
    per_opd: dict[str, dict] = {}
    async for row in db.complaints.aggregate(
        [
            {"$match": {"assigned_opd_id": {"$ne": None}}},
            {
                "$group": {
                    "_id": "$assigned_opd_id",
                    "total": {"$sum": 1},
                    "selesai": {"$sum": {"$cond": [{"$eq": ["$status", "Selesai"]}, 1, 0]}},
                }
            },
        ]
    ):
        per_opd[row["_id"]] = row
    items = []
    for o in opds:
        stat = per_opd.get(o["id"], {})
        items.append(OpdListItem(**o, total=stat.get("total", 0), selesai=stat.get("selesai", 0)))
    return items


@router.post("", response_model=Opd, status_code=201)
async def create_opd(body: OpdCreate, user: dict = Depends(require_admin)):
    code = body.code.strip()
    email = body.email.lower().strip()
    if await db.opds.find_one({"code": code}):
        raise HTTPException(status_code=409, detail=f"Kode OPD {code} sudah dipakai.")
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail=f"Email {email} sudah dipakai akun lain.")
    opd = Opd(
        code=code,
        name=body.name.strip(),
        officer=body.officer.strip(),
        email=email,
        phone=body.phone.strip(),
        categories=body.categories,
        is_active=body.is_active,
    )
    await db.opds.insert_one(opd.model_dump())
    await db.users.insert_one(
        {
            "id": f"usr-{opd.id}",
            "name": opd.officer,
            "email": email,
            "password_hash": hash_password(body.password),
            "role": "opd",
            "opd_id": opd.id,
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
        }
    )
    await log_activity(user, "buat_opd", f"Menambahkan OPD {opd.name} ({opd.code})")
    return opd


@router.put("/{opd_id}", response_model=Opd)
async def update_opd(opd_id: str, body: OpdUpdate, user: dict = Depends(require_admin)):
    opd_doc = await db.opds.find_one({"id": opd_id})
    if not opd_doc:
        raise HTTPException(status_code=404, detail="OPD tidak ditemukan.")
    changes = body.model_dump(exclude_unset=True, exclude_none=True)
    if "email" in changes:
        changes["email"] = changes["email"].lower().strip()
        clash = await db.users.find_one({"email": changes["email"], "opd_id": {"$ne": opd_id}})
        if clash:
            raise HTTPException(status_code=409, detail="Email sudah dipakai akun lain.")
    if "code" in changes and changes["code"] != opd_doc["code"]:
        if await db.opds.find_one({"code": changes["code"]}):
            raise HTTPException(status_code=409, detail="Kode OPD sudah dipakai.")
    allowed = {k: v for k, v in changes.items() if k in {"code", "name", "officer", "email", "phone", "categories", "is_active"}}
    new_password = changes.get("password")
    if allowed:
        await db.opds.update_one({"id": opd_id}, {"$set": allowed})
    if new_password:
        await db.users.update_one(
            {"opd_id": opd_id}, {"$set": {"password_hash": hash_password(new_password)}}
        )
    user_sync: dict = {}
    if "officer" in allowed:
        user_sync["name"] = allowed["officer"]
    if "email" in allowed:
        user_sync["email"] = allowed["email"]
    if "is_active" in allowed:
        user_sync["is_active"] = allowed["is_active"]
    if user_sync:
        await db.users.update_one({"opd_id": opd_id}, {"$set": user_sync})
    await log_activity(user, "ubah_opd", f"Memperbarui OPD {opd_doc['name']}")
    updated = await db.opds.find_one({"id": opd_id})
    return Opd(**updated)


@router.delete("/{opd_id}", status_code=204)
async def delete_opd(opd_id: str, user: dict = Depends(require_admin)):
    opd_doc = await db.opds.find_one({"id": opd_id})
    if not opd_doc:
        raise HTTPException(status_code=404, detail="OPD tidak ditemukan.")
    await db.opds.delete_one({"id": opd_id})
    await db.users.delete_one({"opd_id": opd_id})
    await log_activity(user, "hapus_opd", f"Menghapus OPD {opd_doc['name']} ({opd_doc['code']})")
    return None
