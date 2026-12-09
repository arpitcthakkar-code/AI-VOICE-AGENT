from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core.config import settings
from app.core.database import init_db
from app.core.redis import close_redis
from app.api.v1 import auth, meetings, voice, transcripts, admin
from app.websocket.translation_pipeline import handle_translation_ws


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield
    await close_redis()


app = FastAPI(
    title="VoiceTranslate API",
    description="Real-time AI voice translation with voice cloning",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(meetings.router, prefix="/api/v1")
app.include_router(voice.router, prefix="/api/v1")
app.include_router(transcripts.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")


@app.websocket("/ws/translate")
async def translate_websocket(websocket: WebSocket):
    await handle_translation_ws(websocket)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
