import asyncio
import base64
import logging
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Entry, User
from app.repositories import entry_repo
from app.schemas import TranscribeRequest, TranscribeResponse
from app.services.diary_service import _run_summary, _run_transcription
from app.services.search_service import index_entry

logger = logging.getLogger(__name__)

router = APIRouter(tags=["transcribe"])

AUDIO_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "audio")


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(
    body: TranscribeRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    os.makedirs(AUDIO_DIR, exist_ok=True)

    try:
        audio_bytes = base64.b64decode(body.data)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 audio data")

    entry_id = str(uuid.uuid4())
    ext = ".wav" if body.format == "pcm16" else ".m4a"
    audio_filename = f"{entry_id}{ext}"
    audio_path = os.path.join(AUDIO_DIR, audio_filename)

    with open(audio_path, "wb") as f:
        f.write(audio_bytes)

    entry = Entry(
        id=entry_id,
        user_id=user.id,
        status="processing",
        audio_path=audio_path,
        entry_date=datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    )
    entry = await entry_repo.create_entry(db, entry)

    try:
        entry.status = "transcribing"
        await entry_repo.update_entry(db, entry)

        result = await _run_transcription(audio_path)
        entry.transcription = result["transcript"]
        entry.language_code = result["language_code"]
        entry.language_name = result["language_name"]

        entry.status = "summarizing"
        await entry_repo.update_entry(db, entry)

        summary = await _run_summary(entry.transcription)
        if not entry.transcription or entry.transcription == "[silence detected]":
            summary = {"summary": "A quiet moment with no speech detected.", "mood": "silent", "tags": ["silence"]}
        entry.ai_summary = summary["summary"]
        entry.mood = summary["mood"]
        entry.tags = summary.get("tags", [])

        entry.status = "completed"
        await entry_repo.update_entry(db, entry)

        try:
            asyncio.ensure_future(index_entry(entry))
        except Exception:
            logger.exception("Failed to schedule indexing for entry %s", entry.id)

    except Exception as e:
        logger.error("Error processing entry %s: %s", entry.id, e)
        entry.status = "failed"
        entry.error_message = str(e)
        try:
            await entry_repo.update_entry(db, entry)
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"Transcription failed: {e}")

    return TranscribeResponse(
        transcript=entry.transcription or "[silence detected]",
        translation=entry.translation,
        languageCode=entry.language_code,
        languageName=entry.language_name,
    )
