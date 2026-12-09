# Smart Manual Backend

Express + lowdb backend for the Smart Manual interactive employee onboarding system.

## Quick Start

```bash
cd backend
npm install
npm start
# Server runs on http://localhost:5000
```

## Requirements

- Node.js 18+
- System tools: `pdftotext`, `pdftoppm`, `tesseract` (for PDF extraction + OCR)
- FreeLLMAPI running on `http://localhost:3001/v1` (model `auto`)

## Environment Variables

Create `.env` from `.env.example`:

```bash
cp .env.example .env
# Edit .env with your values:
# PORT=5000
# JWT_SECRET=<random 64-char hex>
# FREELLMAPI_URL=http://localhost:3001/v1
# FREELLMAPI_MODEL=auto
# FREELLMAPI_KEY=<your FreeLLMAPI key>
```

## API Endpoints

All endpoints under `/api`:

| Area | Endpoints |
|------|-----------|
| Auth | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` |
| Manuals | `GET/POST/PUT/PATCH/DELETE /manuals`, `POST /manuals/upload`, `GET /manuals/jobs/:jobId`, `POST /manuals/:id/ai-quizzes`, `GET /manuals/:id/analytics` |
| Sections | `GET /sections/manual/:manualId`, `GET /sections/search`, `POST/PUT/DELETE /sections`, `PATCH /sections/reorder` |
| Quizzes | `GET /quizzes/section/:sectionId`, `POST/PUT/DELETE /quizzes`, `POST /quizzes/:quizId/submit` |
| Progress | `GET /progress`, `POST /progress/acknowledge`, `GET /progress/certificate/:manualId` |
| Employees | `GET/POST /employees` (manager) |
| Assignments | `GET /assignments/my` (employee), `POST /assignments` (manager) |
| Dashboard | `GET /dashboard/manager`, `GET /dashboard/employee` |
| AI | `POST /ai/improve-section`, `POST /ai/generate-quiz` |

## Demo Accounts

- Manager: `manager@company.com` / `password123`
- Employee: `employee@company.com` / `password123`

## Running Tests

### Pipeline Tests (no network, pure helpers)

```bash
node --test backend/tests/pipeline.test.mjs
```

### API Smoke Test (requires server running)

```bash
# Terminal 1: start server
npm start

# Terminal 2: run smoke test
node --test backend/tests/api.smoke.mjs
```

## PDF → Manual Pipeline

1. Manager uploads PDF via `POST /api/manuals/upload` → returns `202 {jobId}`
2. Poll `GET /api/manuals/jobs/:jobId` every 1.2s until `status: "ready"`
3. Job creates manual (unpublished) + sections + quizzes
4. Manager reviews, publishes via `PATCH /api/manuals/:id/publish {isPublished:true, employeeIds:[]}`
5. Employee sees manual, reads sections, takes quizzes, e-signs, gets certificate

## Database

JSON file at `backend/db.json`. Collections per SPEC §3:
- users, manuals, sections, quizzes, questions, answerOptions
- assignments, sectionProgress, quizAttempts, acknowledgments
- generationJobs, notifications, emailOutbox

## Development

```bash
npm run dev  # uses node --watch
```

## Notes

- All AI calls go through FreeLLMAPI (http://localhost:3001/v1, model auto) with 120s timeout, 3 retries with backoff
- Heuristic fallback ensures pipeline works even if LLM is down
- Uploads stored in `backend/uploads/` (max 25MB, PDF only)
- No real email sending — logged to `emailOutbox` collection