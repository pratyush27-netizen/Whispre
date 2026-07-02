import asyncio
import logging

from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.database import async_session_factory, engine
from app.database import get_db
from app.dependencies import get_current_user_jwt
from app.models import Base
from app.routers import analytics, auth, config, entries, search, transcribe
from app.worker import register_client, unregister_client, worker_loop

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    worker_task = asyncio.create_task(worker_loop())
    yield
    worker_task.cancel()
    try:
        await worker_task
    except asyncio.CancelledError:
        pass
    await engine.dispose()


app = FastAPI(title="MyDiary API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics.router)
app.include_router(auth.router)
app.include_router(config.router)
app.include_router(entries.router)
app.include_router(transcribe.router)
app.include_router(search.router)


@app.get("/health")
async def health():
    return {"ok": True}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = ""):
    await websocket.accept()
    try:
        async with async_session_factory() as db:
            user = await get_current_user_jwt(token, db)
    except Exception:
        await websocket.send_json({"type": "error", "detail": "Invalid token"})
        await websocket.close()
        return

    await register_client(user.id, websocket)
    logger.info("WebSocket connected: user=%s", user.id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        await unregister_client(user.id)
        logger.info("WebSocket disconnected: user=%s", user.id)
