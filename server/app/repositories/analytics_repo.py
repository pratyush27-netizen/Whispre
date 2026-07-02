import logging
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db_utils import retry_on_lock
from app.models import AppEvent, Entry, SearchLog

logger = logging.getLogger(__name__)


async def create_search_log(db: AsyncSession, log: SearchLog) -> SearchLog:
    db.add(log)
    await retry_on_lock(db.commit())
    await db.refresh(log)
    return log


async def create_app_event(db: AsyncSession, event: AppEvent) -> AppEvent:
    db.add(event)
    await retry_on_lock(db.commit())
    await db.refresh(event)
    return event


async def get_search_logs(
    db: AsyncSession,
    user_id: str,
    limit: int = 20,
) -> List[SearchLog]:
    result = await db.execute(
        select(SearchLog)
        .where(SearchLog.user_id == user_id)
        .order_by(SearchLog.created_at.desc())
        .limit(limit)
    )
    return list(result.scalars().all())


async def get_analytics_summary(
    db: AsyncSession,
    user_id: str,
) -> dict:
    day_ago = datetime.now(timezone.utc) - timedelta(days=1)
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)

    entries_result = await db.execute(
        select(func.count()).select_from(Entry).where(Entry.user_id == user_id)
    )
    total_entries = entries_result.scalar() or 0

    entries_week = await db.execute(
        select(func.count())
        .select_from(Entry)
        .where(Entry.user_id == user_id, Entry.created_at >= week_ago)
    )
    entries_this_week = entries_week.scalar() or 0

    search_result = await db.execute(
        select(func.count()).select_from(SearchLog).where(SearchLog.user_id == user_id)
    )
    total_searches = search_result.scalar() or 0

    search_week = await db.execute(
        select(func.count())
        .select_from(SearchLog)
        .where(SearchLog.user_id == user_id, SearchLog.created_at >= week_ago)
    )
    searches_this_week = search_week.scalar() or 0

    failed_result = await db.execute(
        select(func.count())
        .select_from(SearchLog)
        .where(SearchLog.user_id == user_id, SearchLog.success == False)
    )
    failed_searches = failed_result.scalar() or 0

    avg_latency = await db.execute(
        select(func.avg(SearchLog.latency_ms)).where(
            SearchLog.user_id == user_id,
            SearchLog.success == True,
            SearchLog.created_at >= day_ago,
        )
    )
    avg_latency_val = avg_latency.scalar()

    return {
        "total_entries": total_entries,
        "entries_this_week": entries_this_week,
        "total_searches": total_searches,
        "searches_this_week": searches_this_week,
        "failed_searches": failed_searches,
        "avg_latency_ms": round(avg_latency_val) if avg_latency_val else None,
    }
