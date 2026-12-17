"""Activity log helper — every admin/OPD/system action lands in `activity_logs`."""

import uuid
from datetime import datetime, timezone

from lib.constants import ACTIONS
from lib.db import db


async def log_activity(actor: dict | None, action: str, detail: str) -> None:
    """actor: principal dict ({id, name, email, role, opd_id}) or None for system events."""
    if action not in ACTIONS:
        action = "lainnya"
    doc = {
        "id": str(uuid.uuid4()),
        "at": datetime.now(timezone.utc),
        "actor_name": actor["name"] if actor else "Sistem",
        "actor_role": actor["role"] if actor else "sistem",
        "action": action,
        "detail": detail,
    }
    await db.activity_logs.insert_one(doc)
