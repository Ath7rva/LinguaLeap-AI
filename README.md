# LinguaLeap AI

Intelligent language learning platform for Hindi, Japanese and German, with an AI tutor, translation, pronunciation scoring and progress tracking.

**Live demo:** https://lingualeap-ai-eight.vercel.app

**API documentation:** https://lingualeap-api.vercel.app/docs

## Features

* AI tutor with conversation context, corrections and explanations
* Translation with pronunciation and usage details
* Pronunciation practice with a score and word by word results
* Listening exercises at two speeds
* Personalised exercises generated from the learner's weakest skill
* Structured lessons from A1 to B1 with a placement check
* Vocabulary review with SM-2 spaced repetition
* Progress tracking with accuracy, daily activity, streaks and skill scores
* Email accounts, demo workspaces, data export and account deletion

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Zustand |
| Backend | Python, FastAPI, SQLAlchemy, Alembic |
| Database | PostgreSQL (SQLite for local development) |
| AI | GPT OSS 120B and Whisper Large v3 Turbo on Groq |
| Testing | Pytest, Vitest, Playwright, GitHub Actions |
| Hosting | Vercel, Neon |

## Architecture

```
React + TypeScript  >  FastAPI  >  PostgreSQL
                          |
                          +>  Groq (chat models and Whisper)
```

| Path | Responsibility |
| --- | --- |
| `frontend/src/pages/platform` | Application screens |
| `frontend/src/components` | Shared components |
| `backend/app/api/routes` | REST endpoints |
| `backend/app/services` | AI, spaced repetition, pronunciation, placement and analytics |
| `backend/migrations` | Database migrations |

See [Architecture](docs/ARCHITECTURE.md) for details. The [project report](docs/LinguaLeap_AI_Implementation_Aligned_Report.pdf) covers the initial version.

## Getting started

Backend:

```bash
cd backend
cp .env.example .env        # add your GROQ_API_KEY
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173, proxies /api to port 8000
```

## Tests

```bash
cd backend && python -m pytest -q
cd frontend && npm test && npm run test:e2e
```

The browser tests run the real API and cover the demo, exercises, lesson unlocking, sign in errors and phone layout. GitHub Actions runs everything on each push.
