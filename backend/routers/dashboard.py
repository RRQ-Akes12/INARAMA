"""Router: /api/dashboard — statistik ter-scope per role (admin: semua, OPD: miliknya)."""

from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends

from lib.auth import get_current_user
from lib.constants import STATUSES
from lib.db import db
from lib.dates import as_utc, mongo_tz_offset
from models.complaint import Complaint
from models.dashboard import (
    CategoryCount,
    DailyCount,
    DashboardStats,
    OpdPerformance,
    StatusTotals,
)

router = APIRouter()

STATUS_KEYS = {
    "Baru": "baru",
    "Ditugaskan": "ditugaskan",
    "Dalam Proses": "diproses",
    "Selesai": "selesai",
    "Ditolak": "ditolak",
}


@router.get("/stats", response_model=DashboardStats)
async def stats(user: dict = Depends(get_current_user)):
    base = {} if user["role"] == "admin" else {"assigned_opd_id": user["opd_id"]}
    total = await db.complaints.count_documents(base)
    counts: dict[str, int] = {}
    for s in STATUSES:
        counts[s] = await db.complaints.count_documents({**base, "status": s})
    totals = StatusTotals(
        total=total,
        baru=counts.get("Baru", 0),
        ditugaskan=counts.get("Ditugaskan", 0),
        diproses=counts.get("Dalam Proses", 0),
        selesai=counts.get("Selesai", 0),
        ditolak=counts.get("Ditolak", 0),
    )
    completion_pct = round(totals.selesai / total * 100, 1) if total else 0.0

    avg_rows = await db.complaints.aggregate(
        [
            {"$match": {**base, "resolved_hours": {"$ne": None}}},
            {"$group": {"_id": None, "avg": {"$avg": "$resolved_hours"}}},
        ]
    ).to_list(1)
    avg_hours = round(avg_rows[0]["avg"], 1) if avg_rows and avg_rows[0].get("avg") is not None else None

    by_category = [
        CategoryCount(category=r["_id"] or "Lainnya", count=r["count"])
        async for r in db.complaints.aggregate(
            [
                {"$match": base},
                {"$group": {"_id": "$category", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
            ]
        )
    ]

    # Tren 14 hari terakhir, dikelompokkan pada kalender WITA (server-side).
    tz_name = __import__("os").environ.get("APP_TZ", "Asia/Makassar")
    offset = mongo_tz_offset(tz_name)
    today = datetime.now(ZoneInfo(tz_name)).date()
    start_utc = datetime.combine(today - timedelta(days=13), time.min, tzinfo=ZoneInfo(tz_name)).astimezone(timezone.utc)
    daily_rows = {
        r["_id"]: r["count"]
        async for r in db.complaints.aggregate(
            [
                {"$match": {**base, "created_at": {"$gte": start_utc}}},
                {
                    "$group": {
                        "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at", "timezone": offset}},
                        "count": {"$sum": 1},
                    }
                },
            ]
        )
    }
    daily = [
        DailyCount(date=str(today - timedelta(days=i)), count=daily_rows.get(str(today - timedelta(days=i)), 0))
        for i in range(13, -1, -1)
    ]

    by_opd: list[OpdPerformance] = []
    if user["role"] == "admin":
        async for r in db.complaints.aggregate(
            [
                {"$match": {"assigned_opd_id": {"$ne": None}}},
                {
                    "$group": {
                        "_id": "$assigned_opd_id",
                        "name": {"$last": "$assigned_opd_name"},
                        "total": {"$sum": 1},
                        "selesai": {"$sum": {"$cond": [{"$eq": ["$status", "Selesai"]}, 1, 0]}},
                    }
                },
                {"$sort": {"total": -1}},
            ]
        ):
            by_opd.append(
                OpdPerformance(
                    opd_id=r["_id"],
                    opd_name=r.get("name") or "OPD",
                    total=r["total"],
                    selesai=r["selesai"],
                    pct=round(r["selesai"] / r["total"] * 100) if r["total"] else 0,
                )
            )

    recent_docs = (
        await db.complaints.find(base).sort("created_at", -1).limit(5).to_list(5)
    )
    recent = [Complaint(**{**{k: v for k, v in d.items()}, **{f: as_utc(d[f]) for f in ("created_at", "updated_at", "finished_at") if isinstance(d.get(f), datetime)}}) for d in recent_docs]

    return DashboardStats(
        totals=totals,
        completion_pct=completion_pct,
        avg_resolution_hours=avg_hours,
        by_category=by_category,
        daily=daily,
        by_opd=by_opd,
        recent=recent,
    )
