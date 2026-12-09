# Smart Manual

Interactive employee onboarding: turn a handbook PDF into a structured,
quiz-checked course with manager analytics, e-signatures and certificates.

**Stack:** React 18 + Vite + Tailwind · Node.js + Express + lowdb

## Quick start

```bash
# backend → http://localhost:5000
cd backend && npm install && cp .env.example .env && npm start

# frontend → http://localhost:5173
cd frontend && npm install && npm run dev
```

Demo login (password `password123`): `manager@company.com` / `employee@company.com`

## Features

- PDF → structured sections with AI-generated quizzes (deterministic fallback when no model is available)
- Manager: dashboard, manual editor, quiz editor, section videos, publish & assign, employee analytics
- Employee: locked section progression, quizzes with instant feedback, search, e-signature, printable certificate
- Focus Mode: card-based sprint with a 60-second timer, streaks, mid-deck knowledge check and short videos

See **SUBMISSION.md** for setup details, test commands and marking notes.
