import asyncio
import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional, Tuple

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Entry, User
from app.repositories import entry_repo

AUDIO_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "audio")

_MODEL = None


def _get_model():
    global _MODEL
    if _MODEL is None:
        import whisper
        _MODEL = whisper.load_model(settings.whisper_model)
    return _MODEL


def _ensure_audio_dir():
    os.makedirs(AUDIO_DIR, exist_ok=True)


async def create_entry_from_audio(
    db: AsyncSession, user: User, audio_data: bytes, filename: str
) -> Entry:
    _ensure_audio_dir()
    entry_id = str(uuid.uuid4())
    ext = os.path.splitext(filename)[1] or ".m4a"
    audio_filename = f"{entry_id}{ext}"
    audio_path = os.path.join(AUDIO_DIR, audio_filename)

    with open(audio_path, "wb") as f:
        f.write(audio_data)

    entry = Entry(
        id=entry_id,
        user_id=user.id,
        status="processing",
        audio_path=audio_path,
        entry_date=datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    )
    return await entry_repo.create_entry(db, entry)


async def get_user_entry(db: AsyncSession, entry_id: str, user: User) -> Optional[Entry]:
    return await entry_repo.get_entry(db, entry_id, user.id)


async def list_user_entries(
    db: AsyncSession, user: User, page: int = 1, limit: int = 20
) -> Tuple[List[Entry], int]:
    return await entry_repo.list_entries(db, user.id, page, limit)


async def delete_user_entry(db: AsyncSession, entry_id: str, user: User) -> bool:
    entry = await entry_repo.get_entry(db, entry_id, user.id)
    if not entry:
        return False
    if entry.audio_path and os.path.exists(entry.audio_path):
        os.remove(entry.audio_path)
    await entry_repo.delete_entry(db, entry)
    return True


async def _set_entry_failed(entry_id: str, error_message: str) -> None:
    from app.database import async_session_factory

    try:
        async with async_session_factory() as db:
            entry = await db.get(Entry, entry_id)
            if entry:
                entry.status = "failed"
                entry.error_message = error_message
                await entry_repo.update_entry(db, entry)
    except Exception:
        logger.exception("Failed to set entry %s to failed status", entry_id)


async def transcribe_and_summarize(entry_id: str) -> Optional[dict]:
    from app.database import async_session_factory

    async with async_session_factory() as db:
        entry = await db.get(Entry, entry_id)
        if entry is None:
            return None

        try:
            entry.status = "transcribing"
            await entry_repo.update_entry(db, entry)

            if not entry.audio_path or not os.path.exists(entry.audio_path):
                entry.status = "failed"
                entry.error_message = "Audio file not found"
                await entry_repo.update_entry(db, entry)
                return None

            result = await _run_transcription(entry.audio_path)
            entry.transcription = result["transcript"]
            entry.translation = result.get("translation")
            entry.language_code = result["language_code"]
            entry.language_name = result["language_name"]

            entry.status = "summarizing"
            await entry_repo.update_entry(db, entry)

            summary = await _run_summary(entry.transcription)
            entry.ai_summary = summary["summary"]
            entry.mood = summary["mood"]
            entry.tags = summary.get("tags", [])

            entry.status = "completed"
            await entry_repo.update_entry(db, entry)

            try:
                from app.services.search_service import index_entry
                asyncio.ensure_future(index_entry(entry))
            except Exception:
                logger.exception("Failed to schedule indexing for entry %s", entry.id)

            return {
                "user_id": entry.user_id,
                "entry_id": entry.id,
                "transcription": entry.transcription,
                "translation": entry.translation,
                "language_code": entry.language_code,
                "language_name": entry.language_name,
                "ai_summary": entry.ai_summary,
                "mood": entry.mood,
                "tags": entry.tags,
                "status": entry.status,
            }

        except Exception as e:
            logger.error("Error processing entry %s: %s", entry_id, e)
            await _set_entry_failed(entry_id, str(e))
            return None


def _run_transcription_sync(audio_path: str) -> dict:
    model = _get_model()
    result = model.transcribe(audio_path, fp16=False)
    transcript = (result.get("text") or "").strip()
    language_code = result.get("language") or "unknown"
    return {
        "transcript": transcript or "[silence detected]",
        "language_code": language_code,
        "language_name": language_code,
    }


async def _run_transcription(audio_path: str) -> dict:
    return await asyncio.to_thread(_run_transcription_sync, audio_path)


_FALLBACK_SUMMARY = {
    "summary": "A reflective journal entry captured during a calm recording session.",
    "mood": "reflective",
    "tags": ["personal", "reflection"],
}


async def _run_summary(transcription: str) -> dict:
    if not settings.gemini_api_key:
        return dict(_FALLBACK_SUMMARY)

    import json
    import time

    from google import genai
    from google.genai.errors import APIError

    def _sync_call() -> dict:
        client = genai.Client(api_key=settings.gemini_api_key)
        last_error = None
        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model="gemini-flash-lite-latest",
                    contents=(
                        "You are a journal assistant. Given a journal entry transcription, "
                        "generate JSON with: summary (1-2 sentences), mood (one word), "
                        "tags (array of 2-3 category words).\n\n"
                        f"Transcription:\n{transcription}"
                    ),
                    config={"response_mime_type": "application/json"},
                )
                return json.loads(response.text)
            except APIError as e:
                last_error = e
                if e.code and 500 <= e.code < 600:
                    time.sleep(1.5 ** attempt)
                    continue
                break
            except (json.JSONDecodeError, Exception) as e:
                last_error = e
                break
        logger.warning("Gemini summary failed after retries: %s", last_error)
        return dict(_FALLBACK_SUMMARY)

    return await asyncio.to_thread(_sync_call)
