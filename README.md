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

Optional development login users can be seeded into MongoDB on backend startup with `SEED_DEV_USERS=true`:

- `reviewer@example.com` / `ReviewerPassword123`
- `admin@example.com` / `AdminPassword123`

## Bootstrap the first admin

Only admins can create internal users through the application. For an empty database, use the one-time seed script to create the first admin account.

Set these values in `backend/.env`:

```env
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_NAME=Admin User
SEED_ADMIN_PASSWORD=replace-with-a-temporary-password
```

Then run:

```bash
npm run seed:admin
```

The script connects to MongoDB, creates an active user with the existing `admin` role, and stores a password hash, not the plain password. If a user with `SEED_ADMIN_EMAIL` already exists, it skips creation.

To verify the admin was created, start the app and log in at `/login` with the seeded email/password, or check the `users` collection in MongoDB.

This seed command is only for bootstrapping the first admin. After that, create users from the protected admin module.

Admin-created users are created with temporary passwords and must change them on first login. Temporary and new passwords must be at least 10 characters and include uppercase, lowercase, and number characters. The seed admin is created with `mustChangePassword=false` so the first admin can immediately access the admin module.

## Reset an admin password

If an existing admin password is forgotten, use the local reset script. This does not create a public reset endpoint.

Set these values in `backend/.env`:

```env
RESET_ADMIN_EMAIL=admin@example.com
RESET_ADMIN_PASSWORD=replace-with-a-temporary-password
```

Then run:

```bash
npm run reset:admin-password
```

The script finds the existing `admin` user by email, hashes the temporary password, reactivates the account, and sets `mustChangePassword=true`. After logging in with the temporary password, the admin must choose a new password.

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
