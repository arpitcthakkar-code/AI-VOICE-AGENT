from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    # App
    APP_NAME: str = "VoiceTranslate"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # Database (sqlite+aiosqlite:///./dev.db for local, postgresql+asyncpg://... for prod)
    DATABASE_URL: str = "sqlite+aiosqlite:///./dev.db"

    # Redis (leave empty to disable in local dev)
    REDIS_URL: str = ""

    # Auth
    SECRET_KEY: str = "change-me-to-a-long-random-string"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # OpenAI
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"

    # Deepgram
    DEEPGRAM_API_KEY: str = ""

    # ElevenLabs
    ELEVENLABS_API_KEY: str = ""
    ELEVENLABS_DEFAULT_VOICE_ID: str = "21m00Tcm4TlvDq8ikWAM"

    # HuggingFace
    HUGGINGFACE_API_KEY: str = ""

    # AWS S3
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "us-east-1"
    S3_BUCKET_NAME: str = "voiceapp-recordings"

    # Google OAuth
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""

    # Microsoft OAuth
    MICROSOFT_CLIENT_ID: str = ""
    MICROSOFT_CLIENT_SECRET: str = ""

    # AI Engines
    STT_ENGINE: str = "deepgram"         # deepgram | openai | faster_whisper
    WHISPER_MODEL_SIZE: str = "large-v3"
    TRANSLATION_ENGINE: str = "openai"   # openai | nllb | seamless
    VOICE_CLONE_ENGINE: str = "elevenlabs"  # elevenlabs | xtts | openvoice

    # Storage
    VOICE_PROFILES_DIR: str = "./voice_profiles"
    RECORDINGS_DIR: str = "./recordings"


settings = Settings()
