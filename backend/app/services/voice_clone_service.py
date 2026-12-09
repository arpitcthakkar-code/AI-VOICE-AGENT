"""Voice cloning & TTS service. Supports ElevenLabs, XTTS-v2, and OpenVoice V2."""
import os
import uuid
from pathlib import Path
from app.core.config import settings

VOICE_PROFILES_DIR = Path(settings.VOICE_PROFILES_DIR)
VOICE_PROFILES_DIR.mkdir(parents=True, exist_ok=True)


async def clone_voice_from_sample(user_id: str, audio_bytes: bytes) -> dict:
    """Create a voice clone profile from an audio sample. Returns engine-specific metadata."""
    if settings.VOICE_CLONE_ENGINE == "elevenlabs":
        return await _clone_elevenlabs(user_id, audio_bytes)
    elif settings.VOICE_CLONE_ENGINE == "xtts":
        return await _clone_xtts(user_id, audio_bytes)
    else:
        return await _clone_openvoice(user_id, audio_bytes)


async def synthesize_speech(
    text: str,
    target_language: str,
    voice_profile_meta: dict,
    emotion: str = "neutral",
) -> bytes:
    """Generate speech in target_language using the cloned voice."""
    if settings.VOICE_CLONE_ENGINE == "elevenlabs":
        return await _tts_elevenlabs(text, voice_profile_meta, emotion)
    elif settings.VOICE_CLONE_ENGINE == "xtts":
        return await _tts_xtts(text, target_language, voice_profile_meta)
    else:
        return await _tts_openvoice(text, target_language, voice_profile_meta)


# ── ElevenLabs ────────────────────────────────────────────────────────────────

async def _clone_elevenlabs(user_id: str, audio_bytes: bytes) -> dict:
    import httpx

    sample_path = VOICE_PROFILES_DIR / f"{user_id}_sample.mp3"
    sample_path.write_bytes(audio_bytes)

    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://api.elevenlabs.io/v1/voices/add",
            headers={"xi-api-key": settings.ELEVENLABS_API_KEY},
            data={"name": f"user_{user_id}", "description": "Auto-cloned voice"},
            files={"files": (sample_path.name, audio_bytes, "audio/mpeg")},
            timeout=60,
        )
        response.raise_for_status()
        voice_id = response.json()["voice_id"]

    return {"elevenlabs_voice_id": voice_id, "sample_audio_path": str(sample_path)}


async def _tts_elevenlabs(text: str, meta: dict, emotion: str) -> bytes:
    import httpx

    voice_id = meta.get("elevenlabs_voice_id", settings.ELEVENLABS_DEFAULT_VOICE_ID)
    stability = 0.4 if emotion in ("excited", "happy", "motivational") else 0.6
    similarity_boost = 0.85

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
            headers={
                "xi-api-key": settings.ELEVENLABS_API_KEY,
                "Content-Type": "application/json",
            },
            json={
                "text": text,
                "model_id": "eleven_turbo_v2_5",
                "voice_settings": {
                    "stability": stability,
                    "similarity_boost": similarity_boost,
                    "style": 0.5,
                    "use_speaker_boost": True,
                },
            },
            timeout=30,
        )
        response.raise_for_status()
        return response.content


# ── XTTS-v2 ───────────────────────────────────────────────────────────────────

async def _clone_xtts(user_id: str, audio_bytes: bytes) -> dict:
    sample_path = VOICE_PROFILES_DIR / f"{user_id}_sample.wav"
    sample_path.write_bytes(audio_bytes)
    return {"sample_audio_path": str(sample_path), "engine": "xtts"}


async def _tts_xtts(text: str, language: str, meta: dict) -> bytes:
    import asyncio
    from TTS.api import TTS  # type: ignore

    sample_path = meta.get("sample_audio_path")
    output_path = str(VOICE_PROFILES_DIR / f"output_{uuid.uuid4().hex}.wav")

    def _run():
        tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2")
        tts.tts_to_file(
            text=text,
            speaker_wav=sample_path,
            language=language[:2],
            file_path=output_path,
        )
        with open(output_path, "rb") as f:
            return f.read()

    audio = await asyncio.get_event_loop().run_in_executor(None, _run)
    os.unlink(output_path)
    return audio


# ── OpenVoice V2 ──────────────────────────────────────────────────────────────

async def _clone_openvoice(user_id: str, audio_bytes: bytes) -> dict:
    sample_path = VOICE_PROFILES_DIR / f"{user_id}_sample.wav"
    sample_path.write_bytes(audio_bytes)
    return {"sample_audio_path": str(sample_path), "engine": "openvoice"}


async def _tts_openvoice(text: str, language: str, meta: dict) -> bytes:
    """OpenVoice V2 inference — requires local model installation."""
    raise NotImplementedError(
        "OpenVoice V2 requires manual model setup. "
        "See: https://github.com/myshell-ai/OpenVoice"
    )
