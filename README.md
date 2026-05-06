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

3. Generate a strong local `AUTH_SECRET` and put it in `backend/.env`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

   Replace the placeholder `AUTH_SECRET` value in `backend/.env` with the generated value. Do not commit `backend/.env`.

4. Start both services:
   ```bash
   npm run dev
   ```

5. Open the app:
   - Frontend: `http://localhost:5173`
   - Backend health: `http://localhost:4000/health`

`backend/.env` is intentionally ignored by git and should contain local secrets only. `backend/.env.example` is safe to commit because it contains placeholders and non-secret demo emails only. Docker builds also exclude `.env` files through `.dockerignore`.

Do not add real secrets, default passwords, reset passwords, or temporary bootstrap passwords to `backend/.env.example`, README examples, Docker files, or source code. Keep those values only in your local `backend/.env` or in your deployment secret manager.

---

## Minimal API endpoints

- `GET /api/auth/me` → current user, permissions, and navigation config
- `POST /api/auth/login` → internal user login
- `POST /api/auth/logout` → revoke stored refresh token and clear refresh cookie
- `GET /api/cases/ae-case-form-config` → public intake config
- `POST /api/cases/draft` → public create draft case
- `POST /api/cases/draft/retrieve` → retrieve a draft with case number and draft token
- `PUT /api/cases/:caseNumber` → public save intake sections
- `POST /api/cases/:caseNumber/submit` → public submit case
- `GET /api/cases/:caseNumber/attachments` → list draft attachments
- `POST /api/cases/:caseNumber/attachments` → upload draft attachments
- `DELETE /api/cases/:caseNumber/attachments/:attachmentId` → delete draft attachment
- `GET /api/reference/drug?name=aspirin` → optional external drug reference lookup

Internal reviewer and admin APIs are mounted under `/api/reviewer` and `/api/admin`.

Consumers/reporters do not need an account to submit adverse event reports. Internal areas use short-lived access tokens plus an HttpOnly refresh cookie. Refresh tokens are stored server-side as hashes, rotated on refresh, and revoked on logout.

Role values are defined in `backend/src/constants/auth.js`:

- `consumer`
- `reviewer`
- `admin`

Optional development login users can be seeded into MongoDB on backend startup with `SEED_DEV_USERS=true`. Demo emails are non-secret placeholders:

- `admin@example.com`
- `reviewer@example.com`
- `reviewer2@example.com`

Passwords are never provided by shared env files. To enable local development seeding, set these values only in `backend/.env`:

```env
SEED_DEV_USERS=true
DEFAULT_ADMIN_EMAIL=admin@example.com
DEFAULT_ADMIN_PASSWORD=<local-admin-password>
DEFAULT_REVIEWER_EMAIL=reviewer@example.com
DEFAULT_REVIEWER_PASSWORD=<local-reviewer-password>
DEFAULT_REVIEWER2_EMAIL=reviewer2@example.com
DEFAULT_REVIEWER2_PASSWORD=<local-reviewer2-password>
```

The backend fails fast if `SEED_DEV_USERS=true` and any required local password is missing.

## External integrations

Drug name fields include optional inline suggestions that call the backend route `GET /api/reference/drug?name=<drug>`. This applies to past drug therapy `drugname` fields for the patient and parent, and to the main Drug section `medicinalproduct` field. React never calls public drug APIs directly, and lookup results are not saved to MongoDB or included in adverse event case submission.

The backend integrates public reference sources:

- RxNorm / RxNav uses approximate term matching to normalize exact or partial drug names, then returns up to 10 concepts with `rxcui`, normalized `name`, `synonym`, and `termType` where available.
- openFDA Drug Label searches public drug labels with wildcard prefixes, then returns up to 5 labels with brand/generic/manufacturer/substance metadata plus adverse reaction, warning, and indication text.
- openFDA FAERS Drug Event powers optional reaction/event and indication term suggestions through `GET /api/reference/meddra-terms?q=<term>&type=<reaction|indication>&limit=10`. Reaction/event fields use `patient.reaction.reactionmeddrapt`; drug indication fields use `patient.drug.drugindication`.

Validation rejects missing names and names shorter than 3 characters before any drug lookup request is made. FAERS term suggestions reject queries shorter than 2 characters, cap result limits, use a short timeout, and cache count results in memory for about 1 hour. External lookups are optional and non-blocking: users can type manually and save or submit even if openFDA or RxNav is unavailable.

The FAERS reaction/event suggestions are public MedDRA PT-style reported terms from openFDA. They are not a replacement for official MedDRA LLT coding, hierarchy lookup, versioning, or MSSO-backed coding workflows.

Optional environment variables:

```env
OPENFDA_API_KEY=
EXTERNAL_API_TIMEOUT_MS=6000
```

## Bootstrap the first admin

Only admins can create internal users through the application. For an empty database, use the one-time seed script to create the first admin account.

Set these values in `backend/.env`:

```env
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_NAME=Admin User
SEED_ADMIN_PASSWORD=<local-temporary-password>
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
RESET_ADMIN_PASSWORD=<local-temporary-password>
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
