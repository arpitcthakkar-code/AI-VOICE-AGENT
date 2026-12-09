"""GPT-4o-powered meeting summary, action items, and transcript export."""
import json
from dataclasses import dataclass, field
from app.core.config import settings


@dataclass
class MeetingSummary:
    summary: str
    key_decisions: list[str]
    action_items: list[str]
    follow_up_tasks: list[str]
    attendance: list[str]


async def generate_meeting_summary(transcript_segments: list[dict]) -> MeetingSummary:
    from openai import AsyncOpenAI

    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    transcript_text = "\n".join(
        f"[{seg['speaker']}]: {seg['text']}" for seg in transcript_segments
    )

    system_prompt = (
        "You are an expert meeting analyst. Given a meeting transcript, produce a structured summary.\n"
        "Respond with JSON:\n"
        "{\n"
        '  "summary": "2-3 sentence overview",\n'
        '  "key_decisions": ["decision 1", ...],\n'
        '  "action_items": ["Owner: Task description", ...],\n'
        '  "follow_up_tasks": ["task 1", ...],\n'
        '  "attendance": ["Name (role/language)", ...]\n'
        "}"
    )

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Transcript:\n{transcript_text}"},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
    )

    data = json.loads(response.choices[0].message.content)
    return MeetingSummary(
        summary=data.get("summary", ""),
        key_decisions=data.get("key_decisions", []),
        action_items=data.get("action_items", []),
        follow_up_tasks=data.get("follow_up_tasks", []),
        attendance=data.get("attendance", []),
    )
