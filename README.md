# VoiceTranslate — Real-Time AI Voice Translation Platform

Speak any language. Everyone hears you in theirs — in your own voice, tone, and emotion.

---

## Quick Start

```bash
# 1. Copy env file and fill in your API keys
cp .env.example .env

# 2. Start everything
docker-compose up --build

# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

---

## Project Structure

```
.
├── backend/                 # FastAPI Python backend
│   ├── app/
│   │   ├── api/v1/         # REST API routes
│   │   │   ├── auth.py     # Register / Login
│   │   │   ├── meetings.py # Create / Join / End meetings
│   │   │   ├── voice.py    # Voice clone upload
│   │   │   ├── transcripts.py
│   │   │   └── admin.py
│   │   ├── core/           # Config, DB, Redis, Security
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── services/       # AI pipeline
│   │   │   ├── stt_service.py          # Whisper STT
│   │   │   ├── translation_service.py  # GPT-4o / NLLB
│   │   │   ├── voice_clone_service.py  # ElevenLabs / XTTS
│   │   │   └── meeting_summary_service.py
│   │   ├── websocket/
│   │   │   └── translation_pipeline.py # Real-time WS handler
│   │   └── main.py
│   ├── alembic/            # DB migrations
│   └── requirements.txt
│
├── frontend/                # Next.js 14 app
│   ├── app/
│   │   ├── page.tsx        # Landing page
│   │   ├── (auth)/login    # Login
│   │   ├── (auth)/signup   # Sign up
│   │   ├── dashboard/      # Dashboard + Voice profile
│   │   ├── meeting/[id]/   # Meeting room
│   │   └── admin/          # Admin panel
│   ├── hooks/
│   │   └── useTranslationWS.ts  # WebSocket + mic hook
│   ├── lib/
│   │   ├── api.ts          # Axios API client
│   │   └── utils.ts
│   └── types/index.ts
│
└── docker-compose.yml
```

---

## AI Pipeline

```
Microphone audio (500ms chunks)
        ↓
  WebSocket /ws/translate
        ↓
  STT: Whisper Large V3        < 300ms
        ↓
  Translation: GPT-4o           < 200ms
  (with emotion detection)
        ↓
  Voice Cloning: ElevenLabs     < 500ms
        ↓
  Listener receives:
    - Caption (original + translated)
    - Audio in their language (speaker's voice)
```

---

## Supported Languages

English · Gujarati · Hindi · Marathi · Bengali · Tamil · Telugu · Punjabi · Urdu · Arabic · French · German · Spanish · Chinese · Japanese · Korean

---

## AI Engine Options

Set in `.env`:

| Setting | Options |
|---|---|
| `STT_ENGINE` | `openai` (Whisper API) · `faster_whisper` (local) |
| `TRANSLATION_ENGINE` | `openai` (GPT-4o) · `nllb` (local Meta NLLB) |
| `VOICE_CLONE_ENGINE` | `elevenlabs` · `xtts` (local XTTS-v2) |

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/register` | Register |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/meetings/` | Create meeting |
| GET | `/api/v1/meetings/{code}` | Get meeting |
| POST | `/api/v1/meetings/{code}/join` | Join meeting |
| POST | `/api/v1/voice/clone` | Upload voice sample |
| WS | `/ws/translate` | Real-time translation stream |
| GET | `/api/v1/admin/analytics` | Admin analytics |

Interactive docs: `http://localhost:8000/docs`

---

## Performance Targets

| Step | Target |
|---|---|
| Speech Recognition | < 300ms |
| Translation | < 200ms |
| Voice Synthesis | < 500ms |
| **Total E2E** | **< 1.5s** |
