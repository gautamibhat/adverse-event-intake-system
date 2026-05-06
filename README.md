# AE Assist

AE Assist is a MERN adverse event intake and review system. It provides a public reporting flow for consumers, protected workspaces for reviewers and administrators, and backend services for case validation, readiness assessment, attachments, audit logging, user management, and reference-data lookups.

The system is designed for intake and internal case preparation workflows. It does not submit reports directly to FDA, EMA, or other regulatory gateways.
# AE Assist

AE Assist is a MERN adverse event intake and review system. It provides a public reporting flow for consumers, protected workspaces for reviewers and administrators, and backend services for case validation, readiness assessment, attachments, audit logging, user management, and reference-data lookups.

The system is designed for intake and internal case preparation workflows. It does not submit reports directly to FDA, EMA, or other regulatory gateways.

## Key Features

- Public adverse event intake wizard with draft save, draft retrieval, attachment upload, and final submission.
- Backend-driven form configuration for adverse event fields, repeatable sections, required fields, and enabled/disabled controls.
- Case readiness checks for minimum-valid case requirements, safety-review readiness, and regulatory-mapping preparation.
- Internal reviewer workspace with case queues, assignment, follow-up requests, review notes, readiness details, attachment downloads, and review reports.
- Admin workspace with dashboard metrics, case assignment, user management, form configuration controls, system settings, and audit log access.
- Authentication for internal users with short-lived access tokens, HttpOnly refresh cookies, hashed refresh tokens, token rotation, and single-session invalidation.
- Public reference-data integrations for drug suggestions and MedDRA-style reaction/indication suggestions through backend proxy endpoints.
- Docker and Docker Compose support for local or deployed containerized operation.

## Architecture

The project follows a MERN monorepo structure with clear backend MVC-style layering and a React/Vite frontend.
## Key Features

- Public adverse event intake wizard with draft save, draft retrieval, attachment upload, and final submission.
- Backend-driven form configuration for adverse event fields, repeatable sections, required fields, and enabled/disabled controls.
- Case readiness checks for minimum-valid case requirements, safety-review readiness, and regulatory-mapping preparation.
- Internal reviewer workspace with case queues, assignment, follow-up requests, review notes, readiness details, attachment downloads, and review reports.
- Admin workspace with dashboard metrics, case assignment, user management, form configuration controls, system settings, and audit log access.
- Authentication for internal users with short-lived access tokens, HttpOnly refresh cookies, hashed refresh tokens, token rotation, and single-session invalidation.
- Public reference-data integrations for drug suggestions and MedDRA-style reaction/indication suggestions through backend proxy endpoints.
- Docker and Docker Compose support for local or deployed containerized operation.

## Architecture

The project follows a MERN monorepo structure with clear backend MVC-style layering and a React/Vite frontend.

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
│   │   ├── serializers/
│   │   ├── serializers/
│   │   ├── services/
│   │   └── utils/
│   ├── public/
│   └── test/
│   │   └── utils/
│   ├── public/
│   └── test/
├── frontend
│   ├── src
│   │   ├── api/
│   │   ├── auth/
│   │   ├── auth/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── hooks/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── query/
│   │   ├── utils/
│   │   ├── query/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js
├── docs/
├── docker-compose.yml
└── Dockerfile
├── docs/
├── docker-compose.yml
└── Dockerfile
```

Backend routes delegate to controllers, controllers delegate business behavior to services, services use Mongoose models and serializers, and middleware handles authentication, authorization, and centralized error responses. The frontend separates API clients, auth state, reusable components, page-level views, layouts, and query keys.
Backend routes delegate to controllers, controllers delegate business behavior to services, services use Mongoose models and serializers, and middleware handles authentication, authorization, and centralized error responses. The frontend separates API clients, auth state, reusable components, page-level views, layouts, and query keys.

## Prerequisites

- Node.js 20+
- npm 10+
- MongoDB running locally, or a MongoDB connection string
- MongoDB running locally, or a MongoDB connection string

## Local Setup
## Local Setup

1. Install dependencies:


   ```bash
   npm install
   ```

2. Create the backend environment file:

2. Create the backend environment file:

   ```bash
   cp backend/.env.example backend/.env
   ```

3. Generate a strong local `AUTH_SECRET`:

3. Generate a strong local `AUTH_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

4. Put the generated value in `backend/.env`. Do not commit `backend/.env`.

5. Start the backend and frontend together:
4. Put the generated value in `backend/.env`. Do not commit `backend/.env`.

5. Start the backend and frontend together:

   ```bash
   npm run dev
   ```

6. Open the application:

6. Open the application:

   - Frontend: `http://localhost:5173`
   - Backend health check: `http://localhost:4000/health`
   - Backend health check: `http://localhost:4000/health`

`backend/.env` is ignored by git and should contain local secrets only. `backend/.env.example` contains placeholders and non-secret sample values. Docker builds also exclude `.env` files through `.dockerignore`.
`backend/.env` is ignored by git and should contain local secrets only. `backend/.env.example` contains placeholders and non-secret sample values. Docker builds also exclude `.env` files through `.dockerignore`.

Do not add real secrets, passwords, default credentials, reset passwords, or temporary bootstrap passwords to source code, README examples, Docker files, or committed environment files. Store them only in `backend/.env` for local development or in a deployment secret manager.

## Application Roles

AE Assist supports three role categories:

- `consumer`: public reporter submitting an adverse event intake form without an account.
- `reviewer`: internal user who reviews submitted cases, requests follow-up, adds review notes, downloads attachments, and prepares cases for mapping.
- `admin`: internal user who manages users, settings, case assignment, form configuration, and audit records.

Consumers do not need an account. Internal reviewer and admin routes are protected by role-aware middleware.

## Internal User Setup

Only admins can create internal users through the application. For a new database, use the one-time seed script to create the first admin account.
Only admins can create internal users through the application. For a new database, use the one-time seed script to create the first admin account.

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

The script creates an active admin user and stores a password hash. If a user with `SEED_ADMIN_EMAIL` already exists, the script skips creation.
The script creates an active admin user and stores a password hash. If a user with `SEED_ADMIN_EMAIL` already exists, the script skips creation.

After the first admin exists, create reviewer and admin users from the protected admin module. Admin-created users receive temporary passwords and must change them on first login. Temporary and new passwords must be at least 10 characters and include uppercase, lowercase, and number characters.

For local development, optional demo users can be seeded on backend startup by setting `SEED_DEV_USERS=true` and providing local-only passwords in `backend/.env`:

```env
SEED_DEV_USERS=true
DEFAULT_ADMIN_EMAIL=admin@example.com
DEFAULT_ADMIN_PASSWORD=<local-admin-password>
DEFAULT_REVIEWER_EMAIL=reviewer@example.com
DEFAULT_REVIEWER_PASSWORD=<local-reviewer-password>
DEFAULT_REVIEWER2_EMAIL=reviewer2@example.com
DEFAULT_REVIEWER2_PASSWORD=<local-reviewer2-password>
```

The backend fails fast when development seeding is enabled but required passwords are missing.
After the first admin exists, create reviewer and admin users from the protected admin module. Admin-created users receive temporary passwords and must change them on first login. Temporary and new passwords must be at least 10 characters and include uppercase, lowercase, and number characters.

For local development, optional demo users can be seeded on backend startup by setting `SEED_DEV_USERS=true` and providing local-only passwords in `backend/.env`:

```env
SEED_DEV_USERS=true
DEFAULT_ADMIN_EMAIL=admin@example.com
DEFAULT_ADMIN_PASSWORD=<local-admin-password>
DEFAULT_REVIEWER_EMAIL=reviewer@example.com
DEFAULT_REVIEWER_PASSWORD=<local-reviewer-password>
DEFAULT_REVIEWER2_EMAIL=reviewer2@example.com
DEFAULT_REVIEWER2_PASSWORD=<local-reviewer2-password>
```

The backend fails fast when development seeding is enabled but required passwords are missing.

## Reset an Admin Password
## Reset an Admin Password

If an existing admin password is forgotten, use the local reset script. This is an operational script, not a public password-reset endpoint.
If an existing admin password is forgotten, use the local reset script. This is an operational script, not a public password-reset endpoint.

Set these values in `backend/.env`:

```env
RESET_ADMIN_EMAIL=admin@example.com
RESET_ADMIN_PASSWORD=<local-temporary-password>
```

Then run:

```bash
npm run reset:admin-password
```

The script finds the existing admin user by email, hashes the temporary password, reactivates the account, and sets `mustChangePassword=true`.

## API Overview

Public case intake endpoints:

- `GET /api/cases/ae-case-form-config` - fetch the public intake form configuration
- `POST /api/cases/draft` - create and save a draft case
- `POST /api/cases/draft/retrieve` - retrieve a draft using case number and draft token
- `PUT /api/cases/:caseNumber` - update an existing draft
- `POST /api/cases/:caseNumber/submit` - submit a completed case
- `GET /api/cases/:caseNumber/attachments` - list draft attachments
- `POST /api/cases/:caseNumber/attachments` - upload draft attachments
- `DELETE /api/cases/:caseNumber/attachments/:attachmentId` - delete a draft attachment

Authentication endpoints:

- `GET /api/auth/me` - fetch the current user, permissions, and navigation config
- `POST /api/auth/login` - log in an internal user
- `POST /api/auth/logout` - revoke the refresh token and clear the refresh cookie
- `POST /api/auth/change-password` - change an internal user's password

Reference endpoints:

- `GET /api/reference/drug?name=aspirin` - fetch optional drug suggestions
- `GET /api/reference/meddra-terms?q=headache&type=reaction&limit=10` - fetch optional reaction or indication term suggestions

Reviewer and admin APIs are mounted under `/api/reviewer` and `/api/admin`.

## External Integrations

Drug name fields include optional inline suggestions that call backend reference routes. React never calls public drug APIs directly, and lookup results are not saved to MongoDB or included in adverse event case submission unless the user selects or types values into the form.

The backend integrates public reference sources:

- RxNorm / RxNav approximate term matching for normalized drug concepts.
- openFDA Drug Label search for brand, generic, manufacturer, substance, adverse reaction, warning, and indication context.
- openFDA FAERS Drug Event counts for reaction/event and indication suggestions.

Validation rejects missing names and names shorter than 3 characters before drug lookup requests are made. FAERS term suggestions reject queries shorter than 2 characters, cap result limits, use a short timeout, and cache count results in memory for about 1 hour.

These integrations are optional and non-blocking. Users can continue manual entry if RxNav or openFDA is unavailable.

Optional environment variables:

```env
OPENFDA_API_KEY=
EXTERNAL_API_TIMEOUT_MS=6000
```

## Testing

Backend tests are located in `backend/test` and cover authentication behavior, external reference services, case readiness rules, serialization, and attachment services.

Run backend tests with:

```bash
npm test -w backend
```

The root `lint` script is currently a placeholder.

## Docker Deployment

The project includes Docker support for running the API, built frontend assets, and MongoDB through Compose.

For deployment details, see [docs/DOCKER_DEPLOYMENT.md](docs/DOCKER_DEPLOYMENT.md).

## Safety and Compliance Notes

AE Assist is an intake and internal review application. It supports structured case capture and preparation, but it is not a validated production pharmacovigilance platform and does not perform direct regulatory submission.

External drug and reaction suggestions are convenience aids from public data sources. They are not a substitute for official MedDRA coding, MSSO-backed terminology workflows, medical review, regulatory validation, or organization-specific safety procedures.
