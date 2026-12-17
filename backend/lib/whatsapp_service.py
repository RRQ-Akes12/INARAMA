"""WhatsApp Business Cloud API service (Meta Cloud API resmi).

Dua mode:
- HIDUP: env WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID tersedia → balasan dikirim
  nyata via Graph API (POST /{phone_number_id}/messages).
- SIMULASI: tanpa kredensial → balasan hanya dicatat sebagai pesan keluar
  (status "simulasi"), sesuai kebutuhan pengujian tanpa WhatsApp sungguhan.

Webhook menerima payload format Meta (entry[].changes[].value.messages[]) —
endpoint simulasi membangun payload dalam format yang sama dan menjalankan
pipeline pemrosesan yang identik.
"""

import hashlib
import hmac
import json
import logging
import os
import time
import uuid
from datetime import datetime, timezone

import httpx
from pymongo import ReturnDocument

from lib.constants import CATEGORY_KEYWORDS, KECAMATAN_KEYWORDS
from lib.db import db

logger = logging.getLogger(__name__)
GRAPH_VERSION = "v21.0"


def is_live() -> bool:
    return bool(os.environ.get("WHATSAPP_TOKEN") and os.environ.get("WHATSAPP_PHONE_NUMBER_ID"))


def detect_category(text: str) -> str:
    t = (text or "").lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(k in t for k in keywords):
            return category
    return "Lainnya"


def detect_kecamatan(text: str) -> str:
    t = (text or "").lower()
    for kecamatan, keywords in KECAMATAN_KEYWORDS.items():
        if any(k in t for k in keywords):
            return kecamatan
    return ""


async def next_ticket_number() -> str:
    year = datetime.now(timezone.utc).year
    doc = await db.counters.find_one_and_update(
        {"key": f"ticket-{year}"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return f"ADU-{year}-{int(doc['seq']):04d}"


async def send_outgoing(wa_id: str, contact_name: str, body: str, ticket: str | None) -> None:
    """Kirim balasan: nyata bila kredensial tersedia, selain itu catat sebagai simulasi."""
    now = datetime.now(timezone.utc)
    status = "simulasi"
    if is_live():
        try:
            async with httpx.AsyncClient(timeout=15) as hc:
                res = await hc.post(
                    f"https://graph.facebook.com/{GRAPH_VERSION}/{os.environ['WHATSAPP_PHONE_NUMBER_ID']}/messages",
                    headers={"Authorization": f"Bearer {os.environ['WHATSAPP_TOKEN']}"},
                    json={
                        "messaging_product": "whatsapp",
                        "to": wa_id,
                        "type": "text",
                        "text": {"body": body},
                    },
                )
            status = "terkirim" if res.status_code == 200 else "gagal"
            if status == "gagal":
                logger.warning("WA send gagal (%s): %s", res.status_code, res.text[:200])
        except Exception as exc:
            status = "gagal"
            logger.warning("WA send error: %s", exc)
    await db.whatsapp_messages.insert_one(
        {
            "id": str(uuid.uuid4()),
            "direction": "keluar",
            "wa_id": wa_id,
            "contact_name": contact_name,
            "type": "text",
            "body": body,
            "media_url": None,
            "ticket": ticket,
            "status": status,
            "created_at": now,
        }
    )


async def create_complaint_from_message(
    contact_name: str,
    wa_id: str,
    msg_type: str,
    body: str,
    media_url: str | None,
    caption: str | None,
    received_at: datetime,
    source: str,
    category_override: str | None = None,
    kecamatan_override: str | None = None,
) -> dict:
    """Satu pesan masuk → satu pengaduan (tiket, media, timeline, auto-reply, log).

    Catatan transaksi: mongod pod berjalan standalone (bukan replica set) sehingga
    transaksi multi-dokumen Mongo tidak tersedia; operasi diurutkan sehingga
    pengaduan ter-insert lebih dulu, sisanya idempotent-parsing (tidak ada duplikat
    tiket karena counter atomik).
    """
    now = datetime.now(timezone.utc)
    ticket = await next_ticket_number()
    category = category_override or detect_category(body)
    kecamatan = kecamatan_override or detect_kecamatan(body)
    complaint = {
        "id": str(uuid.uuid4()),
        "ticket": ticket,
        "source": source,
        "sender_name": contact_name,
        "sender_phone": wa_id,
        "category": category,
        "kecamatan": kecamatan,
        "location_note": None,
        "message": body,
        "status": "Baru",
        "priority": "Sedang",
        "assigned_opd_id": None,
        "assigned_opd_name": None,
        "media_count": 1 if media_url else 0,
        "media_preview": media_url,
        "created_at": received_at,
        "updated_at": now,
        "finished_at": None,
        "resolved_hours": None,
    }
    await db.complaints.insert_one(complaint)
    if media_url:
        await db.complaint_media.insert_one(
            {
                "id": str(uuid.uuid4()),
                "complaint_id": complaint["id"],
                "type": "image" if msg_type == "image" else "document",
                "url": media_url,
                "caption": caption,
                "created_at": received_at,
            }
        )
    await db.complaint_updates.insert_one(
        {
            "id": str(uuid.uuid4()),
            "complaint_id": complaint["id"],
            "at": received_at,
            "actor_name": contact_name,
            "actor_role": "warga",
            "type": "masuk",
            "status": "Baru",
            "note": "Pengaduan diterima via WhatsApp",
        }
    )
    await db.activity_logs.insert_one(
        {
            "id": str(uuid.uuid4()),
            "at": now,
            "actor_name": contact_name,
            "actor_role": "warga",
            "action": "aduan_masuk",
            "detail": f"{ticket} ({category}) dari {contact_name} ({wa_id})",
        }
    )
    await send_outgoing(
        wa_id,
        contact_name,
        (
            "Terima kasih, pengaduan Anda telah tercatat di INARAMA — Pemkab Sabu Raijua.\n"
            f"No. Tiket: {ticket}\nKategori: {category}\n"
            "Petugas kami akan menindaklanjuti maksimal 1x24 jam."
        ),
        ticket,
    )
    return complaint


def build_simulated_payload(
    sender_name: str,
    phone: str,
    message: str,
    media_url: str | None,
) -> dict:
    """Bangun payload webhook Meta dari input simulasi (format sama dengan asli)."""
    msg = {
        "from": phone,
        "id": f"wamid.SIM{uuid.uuid4().hex[:12].upper()}",
        "timestamp": str(int(datetime.now(timezone.utc).timestamp())),
        "type": "text",
        "text": {"body": message},
    }
    if media_url:
        msg = {
            "from": phone,
            "id": msg["id"],
            "timestamp": msg["timestamp"],
            "type": "image",
            "image": {"id": f"SIMMEDIA{uuid.uuid4().hex[:8].upper()}", "link": media_url, "caption": message},
        }
    return {
        "object": "whatsapp_business_account",
        "entry": [
            {
                "id": "SIMULATED_WBA_ID",
                "changes": [
                    {
                        "field": "messages",
                        "value": {
                            "messaging_product": "whatsapp",
                            "metadata": {"display_phone_number": "INARAMA", "phone_number_id": "SIMULATED"},
                            "contacts": [{"profile": {"name": sender_name}, "wa_id": phone}],
                            "messages": [msg],
                        },
                    }
                ],
            }
        ],
    }


async def process_payload(
    payload: dict,
    source: str,
    category_override: str | None = None,
    kecamatan_override: str | None = None,
) -> list[str]:
    """Proses payload webhook: setiap pesan → pesan masuk + pengaduan. Selalu 200."""
    started = time.monotonic()
    tickets: list[str] = []
    error: str | None = None
    payload_id = None
    try:
        for entry in payload.get("entry", []):
            payload_id = entry.get("id")
            for change in entry.get("changes", []):
                value = change.get("value", {})
                contacts = {
                    c.get("wa_id", ""): (c.get("profile") or {}).get("name") or "Warga"
                    for c in value.get("contacts", [])
                }
                for msg in value.get("messages", []):
                    wa_id = msg.get("from", "")
                    name = contacts.get(wa_id) or "Warga"
                    mtype = msg.get("type", "text")
                    body, media_url, caption = "", None, None
                    if mtype == "text":
                        body = (msg.get("text") or {}).get("body", "")
                    elif mtype == "image":
                        img = msg.get("image") or {}
                        body = img.get("caption") or "[Foto lampiran pengaduan]"
                        media_url = img.get("link") or (
                            f"https://graph.facebook.com/{GRAPH_VERSION}/{img['id']}" if img.get("id") else None
                        )
                        caption = img.get("caption")
                    elif mtype == "document":
                        docm = msg.get("document") or {}
                        body = docm.get("caption") or docm.get("filename") or "[Dokumen lampiran]"
                        media_url = (
                            f"https://graph.facebook.com/{GRAPH_VERSION}/{docm['id']}" if docm.get("id") else None
                        )
                        caption = docm.get("filename")
                    else:
                        body = f"[Pesan jenis {mtype}]"
                    ts = msg.get("timestamp")
                    received_at = (
                        datetime.fromtimestamp(int(ts), tz=timezone.utc)
                        if ts and str(ts).isdigit()
                        else datetime.now(timezone.utc)
                    )
                    complaint = await create_complaint_from_message(
                        name, wa_id, mtype, body, media_url, caption, received_at, source,
                        category_override, kecamatan_override,
                    )
                    tickets.append(complaint["ticket"])
                    await db.whatsapp_messages.insert_one(
                        {
                            "id": str(uuid.uuid4()),
                            "direction": "masuk",
                            "wa_id": wa_id,
                            "contact_name": name,
                            "type": mtype,
                            "body": body,
                            "media_url": media_url,
                            "ticket": complaint["ticket"],
                            "status": "diterima",
                            "created_at": received_at,
                        }
                    )
    except Exception as exc:
        error = str(exc)
        logger.exception("Gagal memproses payload webhook")
    await db.webhook_logs.insert_one(
        {
            "id": str(uuid.uuid4()),
            "at": datetime.now(timezone.utc),
            "source": source,
            "payload_id": payload_id,
            "messages": len(tickets),
            "http_status": 200,
            "processing_ms": int((time.monotonic() - started) * 1000),
            "tickets": tickets,
            "error": error,
        }
    )
    return tickets


def verify_signature(raw_body: bytes, signature_header: str | None) -> bool:
    """Validasi X-Hub-Signature-256 bila WHATSAPP_APP_SECRET di-set; tanpa secret → terima."""
    secret = os.environ.get("WHATSAPP_APP_SECRET")
    if not secret:
        return True
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header[len("sha256="):])


def parse_payload(raw: bytes) -> dict:
    return json.loads(raw.decode("utf-8"))
