"""
One-time script to index all existing completed entries into Pinecone.
Usage: python backfill_pinecone.py
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from app.config import settings
from app.database import async_session_factory
from app.models import Entry
from sqlalchemy import select
from app.services.search_service import index_entry


async def main():
    print(f"Backfilling entries into Pinecone index '{settings.pinecone_index_name}'...")
    if not settings.pinecone_api_key or settings.pinecone_api_key == "your-pinecone-api-key":
        print("ERROR: PINECONE_API_KEY is not set in .env")
        return

    async with async_session_factory() as db:
        result = await db.execute(
            select(Entry).where(Entry.status == "completed").order_by(Entry.created_at)
        )
        entries = list(result.scalars().all())

    if not entries:
        print("No completed entries found to index.")
        return

    print(f"Found {len(entries)} completed entries. Indexing...")
    for i, entry in enumerate(entries, 1):
        print(f"  [{i}/{len(entries)}] Indexing entry {entry.id} ({entry.entry_date})...")
        await index_entry(entry)

    print(f"Done! Indexed {len(entries)} entries.")


if __name__ == "__main__":
    asyncio.run(main())
