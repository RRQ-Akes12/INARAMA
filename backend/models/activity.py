"""Pydantic models — activity log."""

from datetime import datetime

from pydantic import BaseModel


class ActivityLog(BaseModel):
    id: str
    at: datetime
    actor_name: str
    actor_role: str
    action: str
    detail: str


class ActivityListResponse(BaseModel):
    items: list[ActivityLog]
    total: int
    page: int
    page_size: int
