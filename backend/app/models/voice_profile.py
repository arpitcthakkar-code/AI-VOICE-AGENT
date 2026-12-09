import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Boolean, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.user import GUID
from app.core.database import Base


class VoiceProfile(Base):
    __tablename__ = "voice_profiles"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("users.id"), unique=True, nullable=False)
    elevenlabs_voice_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sample_audio_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    voice_embedding_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    detected_gender: Mapped[str | None] = mapped_column(String(20), nullable=True)
    detected_accent: Mapped[str | None] = mapped_column(String(50), nullable=True)
    clone_engine: Mapped[str] = mapped_column(String(50), default="elevenlabs")
    is_ready: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="voice_profile")
