"""
Speech-to-text service.

Engines (set STT_ENGINE in .env):
  deepgram      — Deepgram Nova-2 REST API (fastest, best accuracy, recommended)
  openai        — OpenAI Whisper-1 API
  faster_whisper — Local Faster Whisper (no API key needed)
"""
import io
import time
from dataclasses import dataclass
from app.core.config import settings

# Deepgram language code map (ISO 639-1 → Deepgram BCP-47)
_DG_LANG = {
    "en": "en-US", "hi": "hi", "gu": "gu", "mr": "mr",
    "bn": "bn", "ta": "ta", "te": "te", "pa": "pa",
    "ur": "ur", "ar": "ar", "fr": "fr", "de": "de",
    "es": "es", "zh": "zh", "ja": "ja", "ko": "ko",
}


@dataclass
class STTResult:
    text: str
    language: str
    confidence: float
    duration_ms: float


async def transcribe_audio(audio_bytes: bytes, hint_language: str | None = None) -> STTResult:
    start = time.monotonic()

    if settings.STT_ENGINE == "deepgram":
        result = await _transcribe_deepgram(audio_bytes, hint_language)
    elif settings.STT_ENGINE == "openai":
        result = await _transcribe_openai(audio_bytes, hint_language)
    else:
        result = await _transcribe_faster_whisper(audio_bytes, hint_language)

    result.duration_ms = (time.monotonic() - start) * 1000
    return result


# ── Deepgram ──────────────────────────────────────────────────────────────────

async def _transcribe_deepgram(audio_bytes: bytes, hint_language: str | None) -> STTResult:
    import httpx

    dg_lang = _DG_LANG.get(hint_language or "en", "en-US") if hint_language else None

    params: dict = {
        "model": "nova-2",
        "smart_format": "true",
        "punctuate": "true",
        "diarize": "false",
        "detect_language": "true" if not dg_lang else "false",
        "numerals": "true",
    }
    if dg_lang:
        params["language"] = dg_lang

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            "https://api.deepgram.com/v1/listen",
            headers={
                "Authorization": f"Token {settings.DEEPGRAM_API_KEY}",
                "Content-Type": "audio/webm",
            },
            params=params,
            content=audio_bytes,
        )
        response.raise_for_status()
        data = response.json()

    try:
        channel = data["results"]["channels"][0]
        alt = channel["alternatives"][0]
        text = alt.get("transcript", "").strip()
        confidence = alt.get("confidence", 0.0)

        # Deepgram returns detected_language at channel level
        detected = channel.get("detected_language", hint_language or "en")
        # Normalize back to ISO 639-1 (Deepgram returns e.g. "en", "hi", etc.)
        lang = detected.split("-")[0] if detected else (hint_language or "en")
    except (KeyError, IndexError):
        text, confidence, lang = "", 0.0, hint_language or "en"

    return STTResult(text=text, language=lang, confidence=confidence, duration_ms=0)


# ── OpenAI Whisper ────────────────────────────────────────────────────────────

async def _transcribe_openai(audio_bytes: bytes, hint_language: str | None) -> STTResult:
    from openai import AsyncOpenAI

    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    audio_file = io.BytesIO(audio_bytes)
    audio_file.name = "audio.webm"

    kwargs: dict = {"model": "whisper-1", "response_format": "verbose_json"}
    if hint_language:
        kwargs["language"] = hint_language

    response = await client.audio.transcriptions.create(file=audio_file, **kwargs)
    return STTResult(
        text=response.text,
        language=response.language or hint_language or "en",
        confidence=0.95,
        duration_ms=0,
    )


# ── Faster Whisper (local) ────────────────────────────────────────────────────

async def _transcribe_faster_whisper(audio_bytes: bytes, hint_language: str | None) -> STTResult:
    import asyncio
    import tempfile
    import os
    from faster_whisper import WhisperModel

    model = WhisperModel(settings.WHISPER_MODEL_SIZE, device="cpu", compute_type="int8")

    def _run_sync():
        with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as f:
            f.write(audio_bytes)
            tmp_path = f.name
        try:
            segments, info = model.transcribe(
                tmp_path,
                language=hint_language,
                beam_size=5,
                vad_filter=True,
            )
            text = " ".join(s.text for s in segments).strip()
            return text, info.language, float(info.language_probability)
        finally:
            os.unlink(tmp_path)

    text, lang, prob = await asyncio.get_event_loop().run_in_executor(None, _run_sync)
    return STTResult(text=text, language=lang, confidence=prob, duration_ms=0)
