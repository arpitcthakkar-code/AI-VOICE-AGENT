import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.meeting import Meeting
from app.models.translation import Transcript
from app.models.user import User
from app.api.v1.deps import get_current_user
from app.services.meeting_summary_service import generate_meeting_summary

router = APIRouter(prefix="/transcripts", tags=["transcripts"])


@router.get("/{meeting_id}/summary")
async def get_meeting_summary(
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Transcript)
        .where(Transcript.meeting_id == meeting_id, Transcript.transcript_type == "original")
        .order_by(Transcript.created_at)
    )
    transcripts = result.scalars().all()

    if not transcripts:
        raise HTTPException(status_code=404, detail="No transcripts found for this meeting")

    segments = []
    for t in transcripts:
        segments.extend(json.loads(t.content_json))

    summary = await generate_meeting_summary(segments)
    return {
        "summary": summary.summary,
        "key_decisions": summary.key_decisions,
        "action_items": summary.action_items,
        "follow_up_tasks": summary.follow_up_tasks,
        "attendance": summary.attendance,
    }


@router.get("/{meeting_id}/export/txt")
async def export_transcript_txt(
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Transcript).where(Transcript.meeting_id == meeting_id).order_by(Transcript.created_at)
    )
    transcripts = result.scalars().all()

    lines = []
    for t in transcripts:
        segments = json.loads(t.content_json)
        for seg in segments:
            lines.append(f"[{seg.get('speaker', 'Unknown')}]: {seg.get('text', '')}")

    content = "\n".join(lines)
    return Response(
        content=content,
        media_type="text/plain",
        headers={"Content-Disposition": f"attachment; filename=transcript_{meeting_id}.txt"},
    )
