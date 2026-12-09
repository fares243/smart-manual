# Smart Manual — Submission Guide

**Project:** Smart Manual — Interactive Employee Onboarding System
**Author:** Fares Alhaqbani
**Stack:** React 18 + Vite + Tailwind CSS · Node.js + Express + lowdb

## What it does

Smart Manual turns a static employee-handbook PDF into a structured onboarding course:

- **Manager** uploads a PDF; the system extracts the text, structures it into readable sections, and generates a quiz per section (AI-assisted, with a deterministic fallback).
- Managers can edit sections, write or regenerate quizzes, attach a short video to a section, publish the manual and assign it to employees.
- **Employees** read section by section (each section unlocks only after passing the previous quiz), take quizzes with instant feedback and explanations, search inside the manual, e-sign the acknowledgment and download a certificate.
- **Focus Mode** is a fast, card-based reading experience with a 60-second timer, streak tracking, a mid-deck knowledge check and short video suggestions.
- **Analytics** give managers per-employee completion, quiz scores and signature status.

## Run it locally

Requirements: Node.js 18+, npm, and (for PDF import) `pdftotext` from poppler-utils.

```bash
# 1. backend
cd backend
npm install
cp .env.example .env        # set JWT_SECRET; FreeLLMAPI settings optional
npm start                   # http://localhost:5000

# 2. frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Demo accounts (password `password123`):

| Role | Email |
|------|-------|
| Manager | manager@company.com |
| Employee | employee@company.com |

## AI configuration (optional)

PDF import and AI quiz generation call a FreeLLMAPI-compatible endpoint
(`http://localhost:3001/v1`, model `auto`). Configure `FREELLMAPI_URL`,
`FREELLMAPI_MODEL` and `FREELLMAPI_KEY` in `backend/.env`.

If the model endpoint is unavailable, the importer still structures the PDF
deterministically and creates template quizzes, so every flow remains usable.

## Tests

```bash
cd backend
node --test tests/pipeline.test.mjs      # 14 unit tests
node --test tests/api.smoke.mjs          # 15 end-to-end API tests (server must be running)
```

## Notes for the marker

- No API keys, database dumps or uploaded PDFs are included in this archive.
- `backend/db.json` is created on first run with the demo accounts.
- `SPEC.md` contains the architecture and API contract; `STATUS.md` lists what was verified.
