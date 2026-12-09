# Smart Manual

**Turn a static employee handbook PDF into a structured, quiz-checked onboarding course.**

React 18 · Vite · Tailwind CSS · Node.js · Express · lowdb

![Landing page](docs/screenshots/landing.png)

## What it does

Managers upload a PDF handbook. Smart Manual extracts the text, structures it into
readable sections, and generates a quiz for each section. Employees then work through
the manual section by section — each one unlocks only after passing the previous quiz —
and finish with an electronic signature and a printable certificate.

| Manager | Employee |
| --- | --- |
| PDF import with AI-assisted structuring and quizzes | Section-by-section reader with locked progression |
| Manual, section and quiz editor | Instant quiz feedback with explanations |
| Attach a short video to any section | Search inside the manual |
| Publish & assign to employees | E-signature and completion certificate |
| Live progress, scores and signature analytics | Focus Mode: fast cards, timer, streaks, quick checks |

![Manager dashboard](docs/screenshots/dashboard.png)
![Employee manuals](docs/screenshots/manuals.png)
![Focus Mode](docs/screenshots/focus.png)
![Certificate](docs/screenshots/certificate.png)

## Architecture

```
frontend/            React + Vite + Tailwind
  src/pages          Landing, auth, manager area, employee area, Focus Mode
  src/components     UI kit, layout, manager/employee widgets
  src/lib            Focus Mode card builder, utilities
  src/services       API client
backend/             Express + lowdb
  routes             auth, manuals, sections, quizzes, progress, employees, dashboard, ai
  services           PDF extraction, structuring/generation pipeline, FreeLLMAPI client
  scripts            demo seed, re-import, cleanup
  tests              14 pipeline tests + 15 end-to-end API tests
```

The backend also exposes a non-scoring `POST /api/quizzes/:id/check` used by Focus Mode's
mid-deck knowledge check, so practice never affects the employee's recorded attempts.

## Quick start

Requirements: Node.js 18+, npm, and `pdftotext` (poppler-utils) for PDF import.

```bash
# backend → http://localhost:5000
cd backend
npm install
cp .env.example .env        # set JWT_SECRET; FreeLLMAPI settings optional
npm start

# frontend → http://localhost:5173
cd frontend
npm install
npm run dev
```

Demo accounts (password `password123`):

| Role | Email |
| --- | --- |
| Manager | manager@company.com |
| Employee | employee@company.com |

## AI configuration

The PDF pipeline and quiz generation call a FreeLLMAPI-compatible endpoint
(`/v1/chat/completions`, model `auto`). Configure it in `backend/.env`:

```
FREELLMAPI_URL=http://localhost:3001/v1
FREELLMAPI_MODEL=auto
FREELLMAPI_KEY=your_key
```

If the endpoint is unavailable, structuring falls back to a deterministic heading parser
and quizzes fall back to templates — every flow stays usable without a model.

## Tests

```bash
cd backend
node --test tests/pipeline.test.mjs      # text structuring, quiz validation (no network)
node --test tests/api.smoke.mjs          # full upload → publish → quiz → e-sign flow
```

## Notes

- `backend/.env`, the database and uploaded PDFs are local-only and git-ignored.
- `SPEC.md` documents the data model, API contract and pipeline; `STATUS.md` lists verification state.
- Built as a graduation project at Imam University (CCIS).
