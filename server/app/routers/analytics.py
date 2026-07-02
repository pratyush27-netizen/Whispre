import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.repositories import analytics_repo

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


class SearchLogResponse(BaseModel):
    id: str
    query: str
    answer: Optional[str] = None
    context: Optional[str] = None
    entries_count: int = 0
    latency_ms: Optional[int] = None
    success: bool = True
    error_message: Optional[str] = None
    created_at: str


class AnalyticsSummaryResponse(BaseModel):
    total_entries: int
    entries_this_week: int
    total_searches: int
    searches_this_week: int
    failed_searches: int
    avg_latency_ms: Optional[int] = None


@router.get("/search-logs", response_model=list[SearchLogResponse])
async def get_search_logs(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    logs = await analytics_repo.get_search_logs(db, user.id, limit)
    return [
        SearchLogResponse(
            id=log.id,
            query=log.query,
            answer=log.answer,
            context=log.context,
            entries_count=log.entries_count,
            latency_ms=log.latency_ms,
            success=log.success,
            error_message=log.error_message,
            created_at=log.created_at.isoformat() if log.created_at else "",
        )
        for log in logs
    ]


@router.get("/summary", response_model=AnalyticsSummaryResponse)
async def get_analytics_summary(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return await analytics_repo.get_analytics_summary(db, user.id)
