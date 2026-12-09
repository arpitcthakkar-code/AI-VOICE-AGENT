import random
import string
import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone

from app.core.database import get_db
from app.models.meeting import Meeting, MeetingParticipant
from app.models.user import User
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/meetings", tags=["meetings"])


def _gen_room_code() -> str:
    parts = ["".join(random.choices(string.ascii_lowercase, k=3)) for _ in range(3)]
    return "-".join(parts)


def _meeting_dict(m: Meeting) -> dict:
    return {
        "id": str(m.id),
        "room_code": m.room_code,
        "title": m.title,
        "host_id": str(m.host_id),
        "is_active": m.is_active,
        "is_recorded": m.is_recorded,
        "created_at": m.created_at.isoformat() if m.created_at else None,
    }


class CreateMeetingRequest(BaseModel):
    title: str
    is_recorded: bool = False


@router.post("/", status_code=201)
async def create_meeting(
    req: CreateMeetingRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    meeting = Meeting(
        room_code=_gen_room_code(),
        title=req.title,
        host_id=user.id,
        is_recorded=req.is_recorded,
        started_at=datetime.now(timezone.utc),
    )
    db.add(meeting)
    await db.flush()

    participant = MeetingParticipant(
        meeting_id=meeting.id,
        user_id=user.id,
        display_name=user.full_name,
        preferred_language=user.preferred_language,
        is_host=True,
    )
    db.add(participant)
    return _meeting_dict(meeting)


@router.get("/")
async def list_my_meetings(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Meeting).where(Meeting.host_id == user.id).order_by(Meeting.created_at.desc()).limit(20)
    )
    return [_meeting_dict(m) for m in result.scalars().all()]


@router.get("/{room_code}")
async def get_meeting(
    room_code: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(select(Meeting).where(Meeting.room_code == room_code))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return _meeting_dict(meeting)


@router.post("/{room_code}/join")
async def join_meeting(
    room_code: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(select(Meeting).where(Meeting.room_code == room_code))
    meeting = result.scalar_one_or_none()
    if not meeting or not meeting.is_active:
        raise HTTPException(status_code=404, detail="Meeting not found or ended")

    existing = await db.execute(
        select(MeetingParticipant).where(
            MeetingParticipant.meeting_id == meeting.id,
            MeetingParticipant.user_id == user.id,
        )
    )
    if not existing.scalar_one_or_none():
        participant = MeetingParticipant(
            meeting_id=meeting.id,
            user_id=user.id,
            display_name=user.full_name,
            preferred_language=user.preferred_language,
        )
        db.add(participant)

    return {"meeting_id": str(meeting.id), "room_code": meeting.room_code, "title": meeting.title}


@router.post("/{room_code}/end")
async def end_meeting(
    room_code: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(select(Meeting).where(Meeting.room_code == room_code))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    if str(meeting.host_id) != str(user.id):
        raise HTTPException(status_code=403, detail="Only the host can end the meeting")

    meeting.is_active = False
    meeting.ended_at = datetime.now(timezone.utc)
    return {"status": "ended"}
