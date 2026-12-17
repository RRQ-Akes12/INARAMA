"""Router: /api/activity-logs — audit trail (admin-only)."""

import re

from fastapi import APIRouter, Depends, Query

from lib.auth import require_admin
from lib.db import db
from lib.dates import as_utc
from models.activity import ActivityListResponse, ActivityLog

router = APIRouter()


@router.get("", response_model=ActivityListResponse)
async def list_activity(
    _: dict = Depends(require_admin),
    action: str | None = None,
    q: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
):
    query: dict = {}
    if action:
        query["action"] = action
    if q:
        rx = {"$regex": re.escape(q.strip()), "$options": "i"}
        query["$or"] = [{"actor_name": rx}, {"detail": rx}]
    total = await db.activity_logs.count_documents(query)
    docs = (
        await db.activity_logs.find(query)
        .sort("at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(page_size)
    )
    return ActivityListResponse(
        items=[ActivityLog(**{**d, "at": as_utc(d["at"])}) for d in docs],
        total=total,
        page=page,
        page_size=page_size,
    )
