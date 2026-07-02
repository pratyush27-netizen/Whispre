import asyncio
import logging

from fastapi import WebSocket

from app.database import async_session_factory
from app.repositories import entry_repo
from app.services.diary_service import transcribe_and_summarize

logger = logging.getLogger(__name__)

POLL_INTERVAL_SECONDS = 1
MAX_CONCURRENT_WORKERS = 2

connected_clients: dict[str, WebSocket] = {}


async def register_client(user_id: str, ws: WebSocket) -> None:
    connected_clients[user_id] = ws


async def unregister_client(user_id: str) -> None:
    connected_clients.pop(user_id, None)


async def notify_user(user_id: str, message: dict) -> None:
    ws = connected_clients.get(user_id)
    if ws:
        try:
            await ws.send_json(message)
        except Exception:
            connected_clients.pop(user_id, None)


async def _worker(name: str) -> None:
    while True:
        try:
            async with async_session_factory() as db:
                entry = await entry_repo.claim_pending_entry(db)
        except Exception:
            logger.exception("[%s] error claiming entry", name)
            await asyncio.sleep(POLL_INTERVAL_SECONDS)
            continue

        if entry is None:
            await asyncio.sleep(POLL_INTERVAL_SECONDS)
            continue

        logger.info("[%s] processing entry %s", name, entry.id)
        result = await transcribe_and_summarize(entry.id)
        logger.info("[%s] completed entry %s", name, entry.id)

        if result:
            await notify_user(result["user_id"], {
                "type": "entry_completed",
                "entry_id": result["entry_id"],
                "transcription": result["transcription"],
                "translation": result["translation"],
                "language_code": result["language_code"],
                "language_name": result["language_name"],
                "ai_summary": result["ai_summary"],
                "mood": result["mood"],
                "tags": result["tags"],
                "status": result["status"],
            })


async def worker_loop() -> None:
    logger.info("Starting %d parallel workers", MAX_CONCURRENT_WORKERS)
    workers = [asyncio.create_task(_worker(f"worker-{i}")) for i in range(MAX_CONCURRENT_WORKERS)]
    await asyncio.gather(*workers)
