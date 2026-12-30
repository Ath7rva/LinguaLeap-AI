# LinguaLeap AI

An AI tutor for Hindi, Japanese and German. Ask a question or write a sentence, get corrected, score your speaking, and review new words before you forget them.

**Live demo:** https://lingualeap-ai-eight.vercel.app (press "Try Hindi without an account", no signup)

**API reference:** https://lingualeap-api.vercel.app/docs

## Try this in two minutes

1. Open the demo and go to Tutor. Send `मेरा किताब`. It should catch the gender mistake and save the word to your cards.
2. Go to Practice, then Speaking. Record a phrase and see which words Whisper heard.
3. Press "Write exercises for my weak spots". The model writes three questions and the server validates them before you see them.
4. Open Progress. Only answers that can be right or wrong count towards your score.

## How it works

```
React + TypeScript  >  FastAPI  >  PostgreSQL (Neon)
                          |
                          +>  Groq: chat model and Whisper speech to text
```

| Part | What it does |
| --- | --- |
| `frontend/src/pages/platform` | One file per screen: Today, Lessons, Tutor, Practice, Progress, Account |
| `backend/app/services/ai.py` | Every model call. Output is validated with Pydantic before it is used |
| `backend/app/services/spaced_repetition.py` | SM-2 scheduling for the memory cards |
| `backend/app/services/pronunciation.py` | Compares the target phrase with the Whisper transcript, word by word (character by character for Japanese) |
| `backend/app/services/placement.py` | Six question level check, graded on the server |
| `backend/app/services/accounts.py` | Private demo workspaces that are deleted after 24 hours |

## Decisions worth asking about

* **No invented answers.** If the AI provider fails, the API returns 503 and the page offers a retry. It never shows canned tutoring as if it were real.
* **A list of models, not one.** Groq retired the model this project first used. The backend now tries each model in `GROQ_CHAT_MODELS` in order.
* **Answers stay on the server.** Exercise, listening and placement endpoints never send the correct option to the browser.
* **Honest scoring.** Reading a lesson, asking a question in English and using the translator do not raise your skill level.
* **Refresh token rotation.** Refresh tokens are stored hashed, used once and then replaced.
* **Cold starts.** Migrations are skipped when the schema is already current, because Alembic was slowing down every serverless start.

## Limits

* Pronunciation scoring compares transcripts. It does not analyse the sound itself.
* The placement check is a quick product feature, not an accredited CEFR exam.
* Rate limits are kept in memory unless `REDIS_URL` is set, so each server instance counts separately.
* The project uses hosted models. It does not train or fine tune its own.

More detail, including the optional learning study, is in [Implementation Reality](docs/IMPLEMENTATION_REALITY.md). The [project report](docs/LinguaLeap_AI_Implementation_Aligned_Report.pdf) is kept as a record of the first version.

## Run it locally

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
