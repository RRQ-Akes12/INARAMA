"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [IndexModel([("timestamp", DESCENDING)], name="timestamp_desc")],
    "users": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("email", ASCENDING)], name="email", unique=True),
        IndexModel([("opd_id", ASCENDING)], name="opd_id"),
    ],
    "opds": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("code", ASCENDING)], name="code", unique=True),
    ],
    "complaints": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("ticket", ASCENDING)], name="ticket", unique=True),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
        IndexModel([("status", ASCENDING), ("created_at", DESCENDING)], name="status_created"),
        IndexModel([("assigned_opd_id", ASCENDING), ("created_at", DESCENDING)], name="opd_created"),
        IndexModel([("sender_phone", ASCENDING)], name="sender_phone"),
        IndexModel([("category", ASCENDING)], name="category"),
    ],
    "complaint_media": [
        IndexModel([("complaint_id", ASCENDING), ("created_at", ASCENDING)], name="complaint_created"),
    ],
    "complaint_updates": [
        IndexModel([("complaint_id", ASCENDING), ("at", ASCENDING)], name="complaint_at"),
        IndexModel([("at", DESCENDING)], name="at_desc"),
    ],
    "complaint_assignments": [
        IndexModel([("complaint_id", ASCENDING)], name="complaint"),
    ],
    "whatsapp_messages": [
        IndexModel([("wa_id", ASCENDING), ("created_at", ASCENDING)], name="wa_created"),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
        IndexModel([("ticket", ASCENDING)], name="ticket"),
    ],
    "webhook_logs": [IndexModel([("at", DESCENDING)], name="at_desc")],
    "activity_logs": [
        IndexModel([("at", DESCENDING)], name="at_desc"),
        IndexModel([("action", ASCENDING), ("at", DESCENDING)], name="action_at"),
    ],
    "counters": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
