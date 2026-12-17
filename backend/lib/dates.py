"""Server-side date helpers. The pod clock is UTC — anchor "today" here, never in the browser."""

import os
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

# Sabu Raijua berada di zona WITA (UTC+8).
DEFAULT_TZ = "Asia/Makassar"


def _zone(tz: str | None) -> ZoneInfo:
    return ZoneInfo(tz or os.environ.get("APP_TZ", DEFAULT_TZ))


def today_iso(tz: str | None = None) -> str:
    """Today's date as YYYY-MM-DD in `tz` (default: APP_TZ env, else WITA)."""
    return datetime.now(_zone(tz)).strftime("%Y-%m-%d")


def as_utc(dt: datetime) -> datetime:
    """Motor returns naive UTC datetimes — re-tag them so Pydantic emits an offset."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def mongo_tz_offset(tz: str | None = None) -> str:
    """Offset string untuk Mongo $dateToString, mis. '+08:00' (APP_TZ, default WITA)."""
    off = datetime.now(_zone(tz)).strftime("%z")
    return f"{off[:-2]}:{off[-2:]}"
