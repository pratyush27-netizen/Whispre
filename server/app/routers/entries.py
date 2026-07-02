import os

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import EntryCreatedResponse, EntryListResponse, EntryResponse
from app.services import diary_service

router = APIRouter(prefix="/api/entries", tags=["entries"])


@router.post("", response_model=EntryCreatedResponse, status_code=status.HTTP_201_CREATED)
async def create_entry(
    audio: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    audio_data = await audio.read()
    entry = await diary_service.create_entry_from_audio(db, user, audio_data, audio.filename or "recording.m4a")
    return EntryCreatedResponse(id=entry.id, status=entry.status)


@router.get("", response_model=EntryListResponse)
async def list_entries(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entries, total = await diary_service.list_user_entries(db, user, page, limit)
    return EntryListResponse(
        entries=[EntryResponse.model_validate(e) for e in entries],
        total=total,
        page=page,
        limit=limit,
    )


@router.get("/{entry_id}", response_model=EntryResponse)
async def get_entry(
    entry_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entry = await diary_service.get_user_entry(db, entry_id, user)
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entry not found")
    return EntryResponse.model_validate(entry)


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_entry(
    entry_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    deleted = await diary_service.delete_user_entry(db, entry_id, user)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entry not found")


@router.get("/{entry_id}/audio")
async def get_entry_audio(
    entry_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    entry = await diary_service.get_user_entry(db, entry_id, user)
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Entry not found")
    if not entry.audio_path or not os.path.exists(entry.audio_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio not found")
    return FileResponse(entry.audio_path, media_type="audio/mp4")
