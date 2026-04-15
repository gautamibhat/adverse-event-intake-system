# AE Assist (Starter MERN Scaffold)

AE Assist is a **consumer-first adverse event intake starter application**. This repository intentionally implements only a thin vertical slice:

- create a draft case
- enter minimum-valid fields
- save draft
- review summary
- submit case and view status

> This is **not** a full production safety platform and does **not** implement direct FDA submission.

## Scope intentionally included

- Monorepo structure (`frontend` + `backend`)
- Express + MongoDB + Mongoose backend foundation
- Route/controller/service/model layering
- Centralized error handling and request validation
- Role-aware middleware placeholder (`x-user-role` header)
- Core schemas: case, attachment, follow-up request, audit log, optional reporter PII
- React + Vite frontend with portal shells (consumer/reviewer/admin)
- Consumer multi-step wizard shell and review-before-submit page
- Minimal API integration for draft/save/submit flow
- TODO markers for student-owned work

## Scope intentionally excluded for now

- Advanced authentication/authorization flows
- Full reviewer dashboard and admin features
- Production file storage integration
- Duplicate detection engine
- Advanced analytics and export pipelines
- Full seriousness rules engine
- Complete test suite / CI

---

## Project structure

```txt
.
├── backend
│   ├── src
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   ├── constants/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   └── .env.example
├── frontend
│   ├── src
│   │   ├── api/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js
└── docs/
```

---

## Prerequisites

- Node.js 20+
- npm 10+
- MongoDB running locally (default URI used)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create backend environment file:
   ```bash
   cp backend/.env.example backend/.env
   ```

3. Start both services:
   ```bash
   npm run dev
   ```

4. Open the app:
   - Frontend: `http://localhost:5173`
   - Backend health: `http://localhost:4000/health`

---

## Minimal API endpoints

- `POST /api/v1/cases/draft` → create draft case
- `PUT /api/v1/cases/:caseId/intake` → save intake sections
- `POST /api/v1/cases/:caseId/submit` → submit case
- `GET /api/v1/cases/:caseId` → fetch case

Use header `x-user-role` (`consumer`, `reviewer`, `admin`) for placeholder role checks.

---

## Suggested next tasks (student-owned)

1. Add proper authentication (JWT/session) and role persistence.
2. Build reviewer queue + follow-up UI.
3. Add attachment upload endpoint + local or cloud storage adapter.
4. Expand form sections (medical history, labs, concomitant products) with conditional logic.
5. Add frontend form library and schema-driven validation to reduce boilerplate.

---

## Safety note

This repository is educational and scaffolding-oriented. It is mapping-ready in structure, but does not claim production-grade regulatory submission support.
