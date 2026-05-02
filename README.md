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
- Auth foundation for internal reviewer/admin users
- Role/permission middleware for protected APIs
- Backend-driven navigation config
- Core schemas: case, attachment, follow-up request, audit log, optional reporter PII
- React + Vite frontend with portal shells (consumer/reviewer/admin)
- Consumer multi-step wizard shell and review-before-submit page
- Minimal API integration for draft/save/submit flow
- TODO markers for student-owned work

## Scope intentionally excluded for now

- Persisted user management and password reset flows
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

- `GET /api/auth/me` → current user, permissions, and navigation config
- `POST /api/auth/login` → internal user login
- `POST /api/auth/logout` → clear refresh cookie
- `GET /api/cases/ae-case-form-config` → public intake config
- `POST /api/cases/draft` → public create draft case
- `PUT /api/cases/:caseId` → public save intake sections
- `POST /api/cases/:caseId/submit` → public submit case
- `GET /api/cases/:caseId` → fetch case

Legacy `/cases/*` routes are still mounted for compatibility.

Consumers/reporters do not need an account to submit adverse event reports. Internal areas use access tokens plus an HttpOnly refresh cookie.

Role values are defined in `backend/src/constants/auth.js`:

- `consumer`
- `reviewer`
- `admin`

Development login users are seeded into MongoDB on backend startup unless `SEED_DEV_USERS=false`:

- `reviewer@example.com` / `reviewer-password`
- `admin@example.com` / `admin-password`

---

## Suggested next tasks (student-owned)

1. Add password reset / invitation workflow for internal users.
2. Build reviewer queue + follow-up UI.
3. Add attachment upload endpoint + local or cloud storage adapter.
4. Expand form sections (medical history, labs, concomitant products) with conditional logic.
5. Add frontend form library and schema-driven validation to reduce boilerplate.

---

## Safety note

This repository is educational and scaffolding-oriented. It is mapping-ready in structure, but does not claim production-grade regulatory submission support.
