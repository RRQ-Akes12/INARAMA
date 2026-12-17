"""Router: /api/whatsapp — webhook Meta Cloud API, simulasi, inbox, log webhook.

GET  /api/whatsapp/webhook  → verifikasi subscription Meta (hub.challenge)
POST /api/whatsapp/webhook  → terima pesan masuk (tanpa auth; signature bila secret diset)
POST /api/whatsapp/simulate → simulasi pesan masuk (admin; pipeline identik)
"""

import logging
import os

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse

from lib.audit import log_activity
from lib.auth import require_admin
from lib.db import db
from lib.dates import as_utc
from lib.whatsapp_service import (
    build_simulated_payload,
    is_live,
    parse_payload,
    process_payload,
    verify_signature,
)
from models.whatsapp import (
    SimulateRequest,
    SimulateResponse,
    WaContact,
    WaMessage,
    WebhookAck,
    WebhookLog,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/webhook")
async def verify_webhook(
    hub_mode: str | None = Query(default=None, alias="hub.mode"),
    hub_verify_token: str | None = Query(default=None, alias="hub.verify_token"),
    hub_challenge: str | None = Query(default=None, alias="hub.challenge"),
):
    expected = os.environ.get("WHATSAPP_VERIFY_TOKEN", "inarama-webhook-verify")
    if hub_mode == "subscribe" and hub_verify_token == expected and hub_challenge:
        return PlainTextResponse(content=hub_challenge)
    raise HTTPException(status_code=403, detail="Verifikasi webhook gagal.")


@router.post("/webhook", response_model=WebhookAck)
async def receive_webhook(request: Request):
    raw = await request.body()
    if not verify_signature(raw, request.headers.get("X-Hub-Signature-256")):
        raise HTTPException(status_code=403, detail="Signature tidak valid.")
    try:
        payload = parse_payload(raw)
    except Exception:
        logger.warning("Payload webhook bukan JSON valid")
        return WebhookAck()
    await process_payload(payload, "webhook")
    return WebhookAck()


@router.post("/simulate", response_model=SimulateResponse)
async def simulate_incoming(body: SimulateRequest, user: dict = Depends(require_admin)):
    """Simulasi pesan WhatsApp masuk — membangun payload Meta & menjalankan pipeline asli."""
    payload = build_simulated_payload(body.sender_name.strip(), body.phone.strip(), body.message.strip(), body.media_url)
    category = None if body.category == "auto" else body.category
    tickets = await process_payload(payload, "simulasi", category, body.kecamatan or None)
    await log_activity(
        user,
        "simulasi",
        f"Simulasi pesan WA dari {body.sender_name} ({body.phone})" + (f" → {tickets[0]}" if tickets else ""),
    )
    return SimulateResponse(ticket=tickets[0] if tickets else None)


@router.get("/contacts", response_model=list[WaContact])
async def contacts(_: dict = Depends(require_admin)):
    rows = []
    async for r in db.whatsapp_messages.aggregate(
        [
            {"$sort": {"created_at": 1}},
            {
                "$group": {
                    "_id": "$wa_id",
                    "name": {"$last": "$contact_name"},
                    "last_message": {"$last": "$body"},
                    "last_at": {"$last": "$created_at"},
                    "total": {"$sum": 1},
                }
            },
            {"$sort": {"last_at": -1}},
        ]
    ):
        rows.append(
            WaContact(
                wa_id=r["_id"],
                name=r.get("name") or "Warga",
                last_message=r.get("last_message") or "",
                last_at=as_utc(r["last_at"]),
                total=r["total"],
            )
        )
    return rows


@router.get("/messages", response_model=list[WaMessage])
async def messages(
    _: dict = Depends(require_admin),
    wa_id: str | None = None,
    order: str = "desc",
    page_size: int = Query(default=100, ge=1, le=300),
):
    query = {"wa_id": wa_id} if wa_id else {}
    direction = 1 if order == "asc" else -1
    docs = (
        await db.whatsapp_messages.find(query)
        .sort("created_at", direction)
        .limit(page_size)
        .to_list(page_size)
    )
    return [WaMessage(**{**d, "created_at": as_utc(d["created_at"])}) for d in docs]


@router.get("/webhook-logs", response_model=list[WebhookLog])
async def webhook_logs(_: dict = Depends(require_admin)):
    docs = await db.webhook_logs.find().sort("at", -1).limit(50).to_list(50)
    return [WebhookLog(**{**d, "at": as_utc(d["at"])}) for d in docs]


@router.get("/mode")
async def wa_mode(_: dict = Depends(require_admin)):
    """Status mode integrasi untuk UI (hidup / simulasi)."""
    return {"live": is_live()}
