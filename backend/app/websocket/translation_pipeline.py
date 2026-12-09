"""
Real-time translation pipeline over WebSocket.

Message protocol (JSON):
  Client → Server:
    { "type": "audio_chunk", "audio": "<base64 webm/opus>", "meeting_id": "...", "user_id": "..." }
    { "type": "join", "meeting_id": "...", "user_id": "...", "preferred_language": "en" }
    { "type": "leave", "meeting_id": "...", "user_id": "..." }

  Server → Client:
    { "type": "caption", "speaker_id": "...", "speaker_name": "...",
      "original_text": "...", "translated_text": "...",
      "source_language": "en", "target_language": "gu" }
    { "type": "audio", "speaker_id": "...", "audio": "<base64 mp3>",
      "target_language": "gu" }
    { "type": "error", "message": "..." }
    { "type": "joined", "meeting_id": "...", "participants": [...] }
"""
import asyncio
import base64
import json
import logging
from collections import defaultdict
from fastapi import WebSocket, WebSocketDisconnect

from app.services.stt_service import transcribe_audio
from app.services.translation_service import translate_text
from app.services.voice_clone_service import synthesize_speech

logger = logging.getLogger(__name__)

# room_id → {user_id: {"ws": WebSocket, "name": str, "language": str, "voice_meta": dict}}
_rooms: dict[str, dict[str, dict]] = defaultdict(dict)


async def handle_translation_ws(websocket: WebSocket):
    await websocket.accept()
    current_user: dict | None = None
    current_room: str | None = None

    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")

            if msg_type == "join":
                current_room = msg["meeting_id"]
                current_user = {
                    "ws": websocket,
                    "user_id": msg["user_id"],
                    "name": msg.get("display_name", "Unknown"),
                    "language": msg.get("preferred_language", "en"),
                    "voice_meta": msg.get("voice_meta", {}),
                }
                _rooms[current_room][msg["user_id"]] = current_user

                participants = [
                    {"user_id": uid, "name": p["name"], "language": p["language"]}
                    for uid, p in _rooms[current_room].items()
                ]
                await websocket.send_text(json.dumps({
                    "type": "joined",
                    "meeting_id": current_room,
                    "participants": participants,
                }))
                await _broadcast_event(current_room, msg["user_id"], {
                    "type": "participant_joined",
                    "user_id": msg["user_id"],
                    "name": current_user["name"],
                })

            elif msg_type == "audio_chunk" and current_room and current_user:
                asyncio.create_task(
                    _process_audio_chunk(msg, current_room, current_user)
                )

            elif msg_type == "leave":
                break

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.exception("WS error: %s", e)
        try:
            await websocket.send_text(json.dumps({"type": "error", "message": str(e)}))
        except Exception:
            pass
    finally:
        if current_room and current_user:
            _rooms[current_room].pop(current_user["user_id"], None)
            if not _rooms[current_room]:
                del _rooms[current_room]
            await _broadcast_event(current_room, current_user["user_id"], {
                "type": "participant_left",
                "user_id": current_user["user_id"],
            })


async def _process_audio_chunk(msg: dict, room_id: str, speaker: dict):
    try:
        audio_bytes = base64.b64decode(msg["audio"])
        stt_result = await transcribe_audio(audio_bytes)

        if not stt_result.text.strip():
            return

        tasks = []
        listeners = [
            p for uid, p in _rooms[room_id].items()
            if uid != speaker["user_id"]
        ]

        for listener in listeners:
            tasks.append(_translate_and_deliver(
                stt_result.text,
                stt_result.language,
                listener["language"],
                speaker,
                listener,
            ))

        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

    except Exception:
        logger.exception("Audio chunk processing failed")


async def _translate_and_deliver(
    original_text: str,
    source_lang: str,
    target_lang: str,
    speaker: dict,
    listener: dict,
):
    try:
        translation = await translate_text(original_text, source_lang, target_lang)

        caption_msg = json.dumps({
            "type": "caption",
            "speaker_id": speaker["user_id"],
            "speaker_name": speaker["name"],
            "original_text": original_text,
            "translated_text": translation.translated_text,
            "source_language": source_lang,
            "target_language": target_lang,
            "emotion": translation.detected_emotion,
        })
        await listener["ws"].send_text(caption_msg)

        if speaker.get("voice_meta"):
            audio_bytes = await synthesize_speech(
                translation.translated_text,
                target_lang,
                speaker["voice_meta"],
                translation.detected_emotion,
            )
            audio_b64 = base64.b64encode(audio_bytes).decode()
            await listener["ws"].send_text(json.dumps({
                "type": "audio",
                "speaker_id": speaker["user_id"],
                "audio": audio_b64,
                "target_language": target_lang,
            }))

    except Exception:
        logger.exception("Translate/deliver failed for listener %s", listener["user_id"])


async def _broadcast_event(room_id: str, exclude_user_id: str, event: dict):
    msg = json.dumps(event)
    for uid, p in list(_rooms.get(room_id, {}).items()):
        if uid != exclude_user_id:
            try:
                await p["ws"].send_text(msg)
            except Exception:
                pass
