import logging
from typing import List, Optional, Tuple

from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db_utils import retry_on_lock
from app.models import Entry

logger = logging.getLogger(__name__)


async def create_entry(db: AsyncSession, entry: Entry) -> Entry:
    db.add(entry)
    await retry_on_lock(db.commit())
    await db.refresh(entry)
    return entry


async def get_entry(db: AsyncSession, entry_id: str, user_id: str) -> Optional[Entry]:
    result = await db.execute(
        select(Entry).where(Entry.id == entry_id, Entry.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def list_entries(
    db: AsyncSession, user_id: str, page: int = 1, limit: int = 20
) -> Tuple[List[Entry], int]:
    offset = (page - 1) * limit

    count_result = await db.execute(
        select(func.count()).select_from(Entry).where(Entry.user_id == user_id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Entry)
        .where(Entry.user_id == user_id)
        .order_by(Entry.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    entries = list(result.scalars().all())
    return entries, total


async def update_entry(db: AsyncSession, entry: Entry) -> Entry:
    await retry_on_lock(db.commit())
    await db.refresh(entry)
    return entry


async def delete_entry(db: AsyncSession, entry: Entry) -> None:
    await db.delete(entry)
    await retry_on_lock(db.commit())


async def claim_pending_entry(db: AsyncSession) -> Optional[Entry]:
    result = await db.execute(
        text("""
            UPDATE entries
            SET status = 'transcribing'
            WHERE id = (
                SELECT id FROM entries WHERE status = 'processing' LIMIT 1
            )
            RETURNING id
        """),
    )
    row = result.fetchone()
    if row is None:
        return None
    await retry_on_lock(db.commit())
    return await db.get(Entry, row.id)
