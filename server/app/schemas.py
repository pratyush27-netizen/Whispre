from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class RegisterRequest(BaseModel):
    email: str
    password: str
    display_name: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class UserResponse(BaseModel):
    id: str
    email: str
    display_name: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class EntryResponse(BaseModel):
    id: str
    status: str
    transcription: Optional[str]
    translation: Optional[str]
    language_code: str
    language_name: Optional[str]
    ai_summary: Optional[str]
    mood: Optional[str]
    tags: Optional[List]
    error_message: Optional[str]
    duration_seconds: Optional[int]
    entry_date: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EntryListResponse(BaseModel):
    entries: List[EntryResponse]
    total: int
    page: int
    limit: int


class EntryCreatedResponse(BaseModel):
    id: str
    status: str


class TranscribeRequest(BaseModel):
    data: str
    format: str = "m4a"


class TranscribeResponse(BaseModel):
    transcript: str = ""
    translation: Optional[str] = None
    languageCode: str = "en"
    languageName: str = "english"


class WSEntryUpdate(BaseModel):
    type: str = "entry_completed"
    entry_id: str
    transcription: Optional[str] = None
    translation: Optional[str] = None
    language_code: Optional[str] = None
    language_name: Optional[str] = None
    ai_summary: Optional[str] = None
    mood: Optional[str] = None
    tags: Optional[List] = None
    status: str = "completed"
