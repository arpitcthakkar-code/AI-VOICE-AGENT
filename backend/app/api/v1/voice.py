from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.user import User
from app.models.voice_profile import VoiceProfile
from app.services.voice_clone_service import clone_voice_from_sample
from app.api.v1.deps import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/voice", tags=["voice"])


@router.post("/clone")
async def upload_voice_sample(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not file.content_type.startswith("audio/"):
        raise HTTPException(status_code=400, detail="Audio file required")

    audio_bytes = await file.read()
    if len(audio_bytes) < 10_000:
        raise HTTPException(status_code=400, detail="Audio sample too short (minimum ~10 seconds)")

    meta = await clone_voice_from_sample(str(user.id), audio_bytes)

    result = await db.execute(select(VoiceProfile).where(VoiceProfile.user_id == user.id))
    profile = result.scalar_one_or_none()

    if profile:
        for k, v in meta.items():
            setattr(profile, k, v)
        profile.clone_engine = settings.VOICE_CLONE_ENGINE
        profile.is_ready = True
    else:
        profile = VoiceProfile(
            user_id=user.id,
            clone_engine=settings.VOICE_CLONE_ENGINE,
            is_ready=True,
            **{k: v for k, v in meta.items() if k in VoiceProfile.__table__.columns.keys()},
        )
        db.add(profile)

    await db.flush()
    return {"status": "ready", "engine": settings.VOICE_CLONE_ENGINE}


@router.get("/profile")
async def get_voice_profile(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(select(VoiceProfile).where(VoiceProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    if not profile:
        return {"is_ready": False}
    return {
        "is_ready": profile.is_ready,
        "clone_engine": profile.clone_engine,
        "detected_gender": profile.detected_gender,
        "detected_accent": profile.detected_accent,
    }
