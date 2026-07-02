from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.services import search_service

router = APIRouter(prefix="/api", tags=["search"])


class SearchRequest(BaseModel):
    query: str


class SearchResponse(BaseModel):
    answer: str
    entries: list[dict]
    context: str = ""
    prompt: str = ""


@router.post("/search", response_model=SearchResponse)
async def search(
    body: SearchRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await search_service.answer_question(
        query=body.query,
        user_id=user.id,
        db=db,
        display_name=user.display_name,
    )
    return SearchResponse(**result)
