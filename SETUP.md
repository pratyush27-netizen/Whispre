# MyDiary — Setup Guide

## Overview

A voice-first diary app. Record audio entries → transcribed via Whisper → summarized/mood-tagged via Gemini → searchable via Pinecone vector search.

---

## Tech Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Mobile app | React Native (Expo) | SDK 54 / RN 0.81 |
| Navigation | Expo Router (file-based) | 6.x |
| State | Zustand | 5.x |
| Animations | react-native-reanimated | 4.x |
| Biometrics | expo-local-authentication | 17.x |
| Audio | expo-av | 16.x |
| Backend | Python FastAPI | 0.115+ |
| ASGI server | Uvicorn | 0.34+ |
| ORM | SQLAlchemy 2.0 (async) | 2.0+ |
| Database | SQLite (via aiosqlite) | — |
| Auth | JWT (python-jose + bcrypt) | — |
| Speech-to-text | OpenAI Whisper (`tiny` model) | — |
| AI summaries + mood | Google Gemini `flash-lite-latest` | — |
| Vector search | Pinecone (768d, cosine, serverless) | — |
| Embeddings | Gemini `embedding-2` (768d) | — |

---

## Prerequisites

- macOS (tested) / Linux
- Python **3.9** (the venv uses 3.9 — the server deps have not been tested on 3.14)
- Node.js 20+
- npm 10+
- Expo Go app on your phone (or iOS Simulator / Android Emulator)
- A [Google AI Studio](https://aistudio.google.com/apikey) API key (free tier works)
- A [Pinecone](https://pinecone.io) account + API key (free tier works)

---

## Project Structure

```
MyDiary/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Root layout (auth gate)
│   ├── auth.tsx                  # Auth screen route
│   ├── search.tsx                # Search screen route
│   ├── recording.tsx             # Recording screen route
│   ├── entry/                    # Entry detail routes
│   │   └── [id]/index.tsx
│   └── (tabs)/                   # Tab navigation
│       ├── _layout.tsx
│       ├── index.tsx             # Home timeline tab
│       └── account.tsx           # Account/analytics tab
├── src/
│   ├── screens/                  # Screen components
│   │   ├── AuthScreen/
│   │   ├── HomeScreen/
│   │   ├── RecordingScreen/
│   │   ├── EntryDetailScreen/
│   │   ├── SearchScreen/
│   │   └── AccountScreen/
│   ├── services/                 # API service classes
│   │   ├── AuthService.ts
│   │   ├── EntryService.ts
│   │   ├── SearchService.ts
│   │   ├── TranscriptionJobService.ts
│   │   ├── AudioStreamService.ts
│   │   ├── ConfigService.ts
│   │   └── AnalyticsService.ts
│   ├── store/                    # Zustand stores
│   │   ├── useAuthStore.ts
│   │   └── useDiaryStore.ts
│   ├── components/               # Reusable UI components
│   ├── theme/                    # Colors, typography
│   └── config/                   # Network config
├── server/
│   ├── .env                      # Environment variables (NOT committed)
│   ├── requirements.txt
│   ├── test_pipeline.py          # End-to-end pipeline test
│   ├── backfill_pinecone.py      # Re-index all entries to Pinecone
│   ├── transcribe_local.py       # Local transcription helper
│   ├── db/
│   │   └── mydiary.db            # SQLite database
│   ├── audio/                    # Uploaded audio files
│   └── app/
│       ├── main.py               # FastAPI entry point
│       ├── config.py             # Settings (reads .env)
│       ├── database.py           # Async session factory
│       ├── models.py             # SQLAlchemy models
│       ├── schemas.py            # Pydantic request/response models
│       ├── dependencies.py       # JWT auth dependency
│       ├── db_utils.py           # Retry-on-lock helper
│       ├── worker.py             # Background worker (WebSocket)
│       ├── routers/
│       │   ├── auth.py           # Register, login, me
│       │   ├── entries.py        # CRUD entries
│       │   ├── transcribe.py     # POST /transcribe
│       │   ├── search.py         # POST /api/search
│       │   ├── config.py         # GET/POST /api/config
│       │   └── analytics.py      # GET /api/analytics/*
│       ├── services/
│       │   ├── auth_service.py
│       │   ├── diary_service.py  # Whisper + Gemini summary pipeline
│       │   └── search_service.py # Embedding, Pinecone, answer_question
│       └── repositories/
│           ├── entry_repo.py
│           └── analytics_repo.py
├── package.json
├── tsconfig.json
├── app.json
├── .gitignore
└── SETUP.md                         ← This file
```

---

## Backend Setup

### 1. Create virtual environment & install dependencies

```bash
cd server
python3.9 -m venv .venv          # Must use Python 3.9
source .venv/bin/activate
pip install -r requirements.txt
```

> **Important:** The `.venv` uses Python 3.9. The `google-genai` and `whisper` packages have issues on Python 3.14. If you don't have 3.9, install it via pyenv or Homebrew:
> ```bash
> brew install python@3.9
> ```

### 2. Configure environment

Copy the template below into `server/.env`:

```bash
# Required: Change this in production
JWT_SECRET=your-random-secret-here

# Whisper model size: tiny / base / small / medium / large
WHISPER_MODEL=tiny

# Get a free key: https://aistudio.google.com/apikey
GEMINI_API_KEY=your-gemini-api-key

# Pinecone: https://pinecone.io
PINECONE_API_KEY=your-pinecone-api-key
PINECONE_INDEX_NAME=mydiary

# Debug overlay on search screen (true/false)
DEBUG_SEARCH=true
```

### 3. Run the server

```bash
cd server
../.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Or activate the venv first:

```bash
cd server
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The server starts on **http://localhost:8000**.

### 4. Verify

```bash
curl http://localhost:8000/health
# → {"ok":true}
```

---

## Frontend Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Start Expo

```bash
npx expo start
```

### 3. Open on your phone

- Scan the QR code with **Expo Go** (iOS/Android)
- The app auto-detects the server host from the Expo dev server

---

## Database

**Engine:** SQLite via SQLAlchemy async.

**Location:** `server/db/mydiary.db` (auto-created on first server start).

**Tables:**

| Table | Purpose |
|-------|---------|
| `users` | Auth accounts |
| `entries` | Diary entries (transcription, summary, mood, tags, status) |
| `search_logs` | Every search query + latency + success/fail |
| `app_events` | Generic event log for analytics |

**Schema is auto-created** by SQLAlchemy's `Base.metadata.create_all()` on server startup.

---

## AI Models

### Whisper (Speech-to-Text)

- **Model:** `tiny` (configured via `WHISPER_MODEL` env var)
- **Loaded at:** First call to `diary_service._get_model()` (lazy-loaded singleton)
- **Speed:** ~2-5s for a 1-minute recording on CPU
- **Output:** Transcribed text + language code

### Gemini (Summaries & Mood)

- **Model:** `gemini-flash-lite-latest` (fastest, free-tier friendly)
- **Used for:**
  - Generating 1-2 sentence summaries of transcriptions
  - Detecting mood (e.g., Joyful, Sad, Anxious, Excited)
  - Generating category tags (e.g., Career, Travel, Health)
- **Retry:** 3 attempts with exponential backoff on 5xx errors
- **Fallback:** If all retries fail, uses a default summary + "reflective" mood

### Gemini Embeddings (Vector Search)

- **Model:** `gemini-embedding-2` (768 dimensions)
- **Only used during:** Indexing new entries and embedding search queries

### Pinecone (Vector Database)

- **Index:** Serverless, 768d, cosine similarity, AWS us-east-1
- **What's indexed per entry:** `{summary} | Mood: {mood} | Tags: {tags} | Date: {date}` (max 2048 chars)
- **Raw transcription is never sent** to the embedding model or stored in Pinecone
- **Pinecone metadata stored:** user_id, entry_id, entry_date, mood, tags

---

## Pipeline Architecture

### Recording Flow

```
Phone mic → AudioStreamService → recordingUpload (base64 PCM16/M4A)
    │
    ▼
POST /transcribe (base64 audio + auth header)
    │
    ▼
FastAPI validates JWT → saves audio to server/audio/ → creates Entry (status=processing)
    │
    ▼
Whisper transcribes audio → updates Entry (status=transcribing)
    │
    ▼
Gemini summarizes + detects mood/tags → updates Entry (status=summarizing)
    │
    ▼
Entry saved as "completed" → async Pinecone index_entry()
    │
    ▼
Response returned to phone → Zustand store updated
```

### Search Flow

```
User types query → POST /api/search
    │
    ▼
Gemini embeds query → Pinecone query (user_id filter, top 10)
    │
    ▼
Pinecone returns top 10 entries ranked by cosine similarity (0.0–1.0)
    │
    ▼
Threshold = top_score / 2: entries below threshold are discarded
    │
    ▼
Filtered entries → Gemini flash-lite-latest with context (summaries only, no raw transcription)
    │
    ▼
LLM answer returned to phone + search logged to DB
```

### Data Safety

- **Raw transcriptions never leave your server** — not sent to Gemini for embedding or answering
- **Only summaries** (not full text) are sent to Gemini in search context
- **Pinecone stores vectors + metadata only** (no raw text can be reconstructed)
- **All passwords hashed** with bcrypt

---

## API Endpoints

### Auth (`/api/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Login → JWT token |
| GET | `/api/auth/me` | JWT | Get current user info |

### Entries (`/api/entries`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/` | JWT | Create entry (multipart audio upload) |
| GET | `/` | JWT | List entries (paginated) |
| GET | `/{id}` | JWT | Get single entry |
| DELETE | `/{id}` | JWT | Delete entry |

### Transcription
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/transcribe` | JWT | Upload base64 audio, transcribe, summarize, index |

### Search
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/search` | JWT | Search entries + LLM answer |

### Config
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/config` | JWT | Get runtime config (debug flags) |
| POST | `/api/config` | JWT | Toggle runtime config |

### Analytics
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/analytics/summary` | JWT | Entry/search stats |
| GET | `/api/analytics/search-logs` | JWT | Recent search logs |

### Health
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | No | Server health check |

---

## Debug Overlay

When `debug_search = true` (set via `DEBUG_SEARCH=true` in `.env` or toggled at runtime via `POST /api/config`), a **"DBG"** button appears at the bottom-right after a search.

Tap it to see:
1. **Pinecone relevance scores** — visual bar chart of top entries ranked by similarity
2. **Context sent to LLM** — exactly which entries (summaries only) were passed to Gemini
3. **Full LLM prompt** — the complete prompt including instructions

Enable at runtime:
```bash
curl -X POST http://localhost:8000/api/config \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"key":"debug_search","value":true}'
```

---

## Running the Pipeline Test

A comprehensive end-to-end test creates 20 sample entries, indexes them to Pinecone, and runs 10 search queries:

```bash
cd server
../.venv/bin/python test_pipeline.py
```

This tests:
- Entry creation + DB storage
- Pinecone indexing + ranking
- Threshold filtering (`top_score / 2`)
- LLM answer generation
- Analytics logging

---

## Analytics (Database)

The `search_logs` table tracks every search:
- query, answer, context
- entries_count, latency_ms
- success, error_message
- created_at

The `app_events` table is a generic event log for future tracking.

Query directly:
```bash
sqlite3 server/db/mydiary.db "SELECT mood, COUNT(*) FROM entries GROUP BY mood;"
sqlite3 server/db/mydiary.db "SELECT query, latency_ms, success FROM search_logs ORDER BY created_at DESC;"
```

---

## Ports

| Service | Port |
|---------|------|
| API Server (Uvicorn) | 8000 |
| Expo Dev Server (Metro) | 8081 |

---

## Known Issues

- **Python 3.9 required** for the server venv (newer versions break google-genai/whisper deps)
- **Gemini free tier rate limits**: flash-lite-latest allows ~10 requests/minute, ~1500/day. Upgrade to paid for production
- **SQLite**: Not suitable for multi-user concurrent writes. Swap to PostgreSQL for production
- **Whisper tiny**: Fast but less accurate. Use `base` or `small` for better transcription quality
