"""Translation service with emotion-aware context. Supports OpenAI GPT-4o and NLLB."""
import time
from dataclasses import dataclass
from app.core.config import settings

LANGUAGE_NAMES = {
    "en": "English", "gu": "Gujarati", "hi": "Hindi", "mr": "Marathi",
    "bn": "Bengali", "ta": "Tamil", "te": "Telugu", "pa": "Punjabi",
    "ur": "Urdu", "ar": "Arabic", "fr": "French", "de": "German",
    "es": "Spanish", "zh": "Chinese", "ja": "Japanese", "ko": "Korean",
}


@dataclass
class TranslationResult:
    translated_text: str
    detected_emotion: str
    source_language: str
    target_language: str
    latency_ms: float


async def translate_text(
    text: str,
    source_language: str,
    target_language: str,
) -> TranslationResult:
    if source_language == target_language:
        return TranslationResult(
            translated_text=text,
            detected_emotion="neutral",
            source_language=source_language,
            target_language=target_language,
            latency_ms=0,
        )

    start = time.monotonic()

    if settings.TRANSLATION_ENGINE == "openai":
        result = await _translate_openai(text, source_language, target_language)
    else:
        result = await _translate_nllb(text, source_language, target_language)

    result.latency_ms = (time.monotonic() - start) * 1000
    return result


async def _translate_openai(text: str, src: str, tgt: str) -> TranslationResult:
    from openai import AsyncOpenAI
    import json

    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    src_name = LANGUAGE_NAMES.get(src, src)
    tgt_name = LANGUAGE_NAMES.get(tgt, tgt)

    system_prompt = (
        f"You are a real-time speech translator. Translate from {src_name} to {tgt_name}.\n"
        "Rules:\n"
        "- Preserve the speaker's tone, emotion, formality, and personality exactly\n"
        "- Use natural spoken language, not written prose\n"
        "- Preserve exclamations, pauses (like '...'), emphasis, and energy\n"
        "- Never add explanations\n"
        "Respond with JSON: {\"translation\": \"...\", \"emotion\": \"happy|excited|sad|serious|professional|motivational|angry|calm|neutral\"}"
    )

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": text},
        ],
        response_format={"type": "json_object"},
        temperature=0.3,
        max_tokens=512,
    )

    data = json.loads(response.choices[0].message.content)
    return TranslationResult(
        translated_text=data.get("translation", text),
        detected_emotion=data.get("emotion", "neutral"),
        source_language=src,
        target_language=tgt,
        latency_ms=0,
    )


async def _translate_nllb(text: str, src: str, tgt: str) -> TranslationResult:
    import asyncio
    from transformers import pipeline

    NLLB_CODES = {
        "en": "eng_Latn", "gu": "guj_Gujr", "hi": "hin_Deva", "mr": "mar_Deva",
        "bn": "ben_Beng", "ta": "tam_Taml", "te": "tel_Telu", "pa": "pan_Guru",
        "ur": "urd_Arab", "ar": "arb_Arab", "fr": "fra_Latn", "de": "deu_Latn",
        "es": "spa_Latn", "zh": "zho_Hans", "ja": "jpn_Jpan", "ko": "kor_Hang",
    }

    src_code = NLLB_CODES.get(src, "eng_Latn")
    tgt_code = NLLB_CODES.get(tgt, "eng_Latn")

    def _run():
        translator = pipeline(
            "translation",
            model="facebook/nllb-200-distilled-600M",
            src_lang=src_code,
            tgt_lang=tgt_code,
        )
        result = translator(text, max_length=512)
        return result[0]["translation_text"]

    translated = await asyncio.get_event_loop().run_in_executor(None, _run)
    return TranslationResult(
        translated_text=translated,
        detected_emotion="neutral",
        source_language=src,
        target_language=tgt,
        latency_ms=0,
    )
