# Architecture

## Overview

LinguaLeap AI is a React and TypeScript single page application backed by a FastAPI service and PostgreSQL. Language and speech models are hosted by Groq.

## Frontend

* React, TypeScript, Vite and Zustand
* One route per feature: Today, Lessons, Tutor, Practice, Progress and Account
* Shared components for navigation, audio playback, loading states and error handling

## Backend

* FastAPI with SQLAlchemy models and Alembic migrations
* JWT access tokens with rotating refresh tokens and session revocation
* Rate limits per account and address, with Redis support
* Request IDs, security headers and optional Sentry reporting

## AI services

| Service | Implementation |
| --- | --- |
| Tutor, translation and exercise generation | Groq chat models selected by `GROQ_CHAT_MODELS`. Responses are validated with Pydantic |
| Speech recognition | Whisper Large v3 Turbo on Groq |
| Pronunciation scoring | Compares the transcript with the target phrase at word level, or character level for Japanese |
| Long running tasks | Stored as jobs with status, idempotency key and result |

If the AI provider is unavailable, the API returns 503 and the client offers a retry.

## Learning engine

* SM-2 spaced repetition for vocabulary
* Placement check across A1, A2 and B1, graded on the server
* Mastery tracking for each skill, used to recommend the next activity
* Scores are based on activities with a gradable answer

## Research console

Invited researchers can define experiments, assign consenting learners to groups and view confidence intervals, effect sizes and completion funnels. Simulated records are flagged and excluded from comparisons.

## Demo workspaces

Each demo visitor receives an isolated account with sample activity. The account and its data are removed after 24 hours.
