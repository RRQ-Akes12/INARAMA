"""Pydantic models — dashboard statistics."""


from pydantic import BaseModel

from models.complaint import Complaint


class StatusTotals(BaseModel):
    total: int = 0
    baru: int = 0
    ditugaskan: int = 0
    diproses: int = 0
    selesai: int = 0
    ditolak: int = 0


class CategoryCount(BaseModel):
    category: str
    count: int


class DailyCount(BaseModel):
    date: str  # YYYY-MM-DD (WITA)
    count: int


class OpdPerformance(BaseModel):
    opd_id: str | None = None
    opd_name: str
    total: int
    selesai: int
    pct: int


class DashboardStats(BaseModel):
    totals: StatusTotals
    completion_pct: float
    avg_resolution_hours: float | None = None
    by_category: list[CategoryCount]
    daily: list[DailyCount]
    by_opd: list[OpdPerformance]
    recent: list[Complaint]
