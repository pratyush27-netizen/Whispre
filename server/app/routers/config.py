from fastapi import APIRouter, Depends

from app.config import get_runtime_flag, set_runtime_flag, settings
from app.dependencies import get_current_user
from app.models import User
from pydantic import BaseModel

router = APIRouter(prefix="/api", tags=["config"])


class ConfigResponse(BaseModel):
    debug_search: bool


class ConfigUpdateRequest(BaseModel):
    key: str
    value: bool


@router.get("/config", response_model=ConfigResponse)
async def get_config(user: User = Depends(get_current_user)):
    return ConfigResponse(
        debug_search=get_runtime_flag("debug_search", settings.debug_search),
    )


@router.post("/config", response_model=ConfigResponse)
async def update_config(
    body: ConfigUpdateRequest,
    user: User = Depends(get_current_user),
):
    if body.key == "debug_search":
        set_runtime_flag("debug_search", body.value)
    return ConfigResponse(
        debug_search=get_runtime_flag("debug_search", settings.debug_search),
    )
