# Local Docker setup

Docker Engine or Docker Desktop with Compose v2 is required. Docker runs Node, MongoDB, and the compiled frontend, so host Node and MongoDB are optional.

## First run

```bash
git clone https://github.com/gautamibhat/adverse-event-intake-system.git
cd adverse-event-intake-system
cp .env.example .env
```

Edit root `.env`. Replace `AUTH_SECRET` with a securely generated random value of at least 32 characters. Generate one with `openssl rand -hex 64`, or use a password manager. Set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME`, and `SEED_ADMIN_PASSWORD` to your chosen local credentials. The password needs at least 10 characters, uppercase, lowercase, and a number. There is no built-in password. Keep `.env` out of Git.

If Node is installed, `npm run setup` can create both environment files and generate secrets instead. It never overwrites existing files.

```bash
docker compose up -d --build --wait
docker compose exec api npm run seed:admin
```

Open **http://localhost:4000**. Log in as your seeded admin and change the temporary password. Create reviewers in the admin workspace. Public reporters do not need an account.

`backend/.env` is not used by Compose. Root `.env` supplies the variables explicitly passed through `docker-compose.yml`. MongoDB is available only within the Compose network; the application is bound to the host loopback interface. The API waits for MongoDB's health check before starting.

## Verify and manage

```bash
docker compose ps
curl http://localhost:4000/health
docker compose logs --tail=100 api
docker compose down
```

The health response is `{"status":"ok","service":"ae-assist-backend"}`. `down` keeps reports and attachments in named volumes. `docker compose up -d --build --wait` rebuilds after code changes. **`docker compose down -v` permanently deletes database and attachment volumes.**

## Reset the admin password

Set `RESET_ADMIN_EMAIL` and `RESET_ADMIN_PASSWORD` in root `.env`, then recreate the API and run the operational reset script:

```bash
docker compose up -d api
docker compose exec api npm run reset:admin-password
```

Old sessions are invalidated. Change the temporary password on the next login. Clear bootstrap/reset passwords from `.env` after use and recreate the API to remove them from its environment.

## Troubleshooting

- Missing/placeholder `AUTH_SECRET`: edit root `.env`; keep the generated secret private.
- API startup failure: inspect `docker compose logs api mongo` and confirm Docker is running.
- Port 4000 occupied: stop the conflicting process. If changing the host port, update `CLIENT_URL` and `CLIENT_ORIGINS` in Compose to match.
- No admin: run `seed:admin` inside the API container with the root `.env` credentials.
- No drug suggestions: reference providers are optional and require internet access; manual entry still works.

## Deployment scope

This configuration is for local evaluation with synthetic data. Hosting an instance handling real patient information requires a separate security and operational review, HTTPS, secure cookies, authenticated/restricted database access, backups, retention controls, and deployment-specific privacy policies. The repository includes no validated regulatory gateway integration.

The optional GitLab pipeline and `docker-compose.cicd.yml` retain the original institution-specific deployment configuration. They are not needed for GitHub or local use.
