# Docker Deployment Instructions

## Adverse Event Intake System — MERN Project

This document provides comprehensive instructions for deploying the Adverse Event Intake System using Docker containerisation and Docker Compose orchestration. The deployment ensures reproducibility across different environments and is suitable for both development and production use.

---

## Prerequisites

Before deploying, ensure the following software is installed on your system:

- **Docker** (version 20.10+): [Installation guide](https://docs.docker.com/get-docker/)
- **Docker Compose** (version 2.0+): [Installation guide](https://docs.docker.com/compose/install/)
- **Git**: For cloning the repository

Verify your installation:

```bash
docker --version
docker compose version
```

**Note:** Older Docker installations may use `docker-compose` (with hyphen) instead of `docker compose`. Both commands are equivalent; this document uses the newer `docker compose` syntax.

---

## System Requirements

The application requires the following minimum system resources:

- **Disk Space**: 1 GB for Docker images and persistent volumes
- **Memory**: 2 GB RAM recommended
- **Network**: Port 4000 available for the API server

---

## Project Structure

The Adverse Event Intake System is structured as a MERN application with the following components:

```
adverse-event-intake-system/
├── Dockerfile              # Multi-stage build for Node.js application
├── docker-compose.yml      # Service orchestration configuration
├── backend/                # Express.js backend application
│   ├── package.json
│   └── src/
├── frontend/               # React frontend application
│   ├── package.json
│   └── src/
├── .env                    # Environment variables (user-created)
└── .env.example            # Safe example configuration
```

---

## Docker Services

The `docker-compose.yml` file orchestrates two primary services and two persistent volumes:

### `api` Service
- **Image**: Built from the provided Dockerfile
- **Purpose**: Node.js/Express backend serving the REST API and built React frontend
- **Port**: 4000 (accessible at http://localhost:4000)
- **Technology Stack**: Node.js 20 (Alpine), Express.js, React compiled to static files
- **Health Check**: Automatic health verification every 20 seconds

### `mongo` Service
- **Image**: mongo:7 (Official MongoDB Docker image)
- **Purpose**: NoSQL database for application data persistence
- **Port**: 27017 (internal only, not exposed to host)
- **Database Name**: `ae-assist`
- **Restart Policy**: Unless manually stopped

### `mongo_data` Volume
- Persistent storage for MongoDB database files
- Ensures data persists between container restarts
- Located at `/data/db` within the mongo container

### `uploads_data` Volume
- Persistent storage for file uploads
- Mapped to `/app/backend/uploads` in the API container
- Preserves uploaded files between deployments

---

## Environment Configuration

### `.env.example` File

A safe example configuration file is provided for reference. This file can be safely committed to GitLab and serves as documentation for required environment variables:

```bash
AUTH_SECRET=replace-with-secure-random-secret
SEED_DEV_USERS=false
DEFAULT_ADMIN_EMAIL=admin@example.com
DEFAULT_ADMIN_PASSWORD=
DEFAULT_REVIEWER_EMAIL=reviewer@example.com
DEFAULT_REVIEWER_PASSWORD=
DEFAULT_REVIEWER2_EMAIL=reviewer2@example.com
DEFAULT_REVIEWER2_PASSWORD=
```

### `.env` File (Production Configuration)

**Important**: The actual `.env` file must **not** be committed to GitLab. This file contains sensitive credentials and deployment-specific values.

Create a `.env` file in the project root with the following variables:

| Variable | Description | Required |
|----------|-------------|----------|
| `AUTH_SECRET` | Secret key for JWT token generation (minimum 32 characters) | ✓ Yes |
| `SEED_DEV_USERS` | Whether to populate development users on startup | No |
| `DEFAULT_ADMIN_EMAIL` | Email address for default admin account | No |
| `DEFAULT_ADMIN_PASSWORD` | Password for default admin account | No |
| `DEFAULT_REVIEWER_EMAIL` | Email address for default reviewer account | No |
| `DEFAULT_REVIEWER_PASSWORD` | Password for default reviewer account | No |
| `DEFAULT_REVIEWER2_EMAIL` | Email address for second reviewer account | No |
| `DEFAULT_REVIEWER2_PASSWORD` | Password for second reviewer account | No |

### Environment Variables Set by Docker Compose

The following variables are configured automatically in `docker-compose.yml` and should not be modified unless deploying to production:

| Variable | Value | Purpose |
|----------|-------|---------|
| `NODE_ENV` | `production` | Node.js environment mode |
| `PORT` | `4000` | API server port |
| `MONGO_URI` | `mongodb://mongo:27017/ae-assist` | MongoDB connection string |
| `CLIENT_URL` | `http://localhost:4000` | Application frontend URL |
| `CLIENT_ORIGINS` | `http://localhost:4000` | CORS-allowed origins |
| `COOKIE_SECURE` | `false` | HTTP-only cookies (change to `true` for HTTPS) |
| `COOKIE_SAME_SITE` | `lax` | CSRF protection level |
| `JSON_BODY_LIMIT` | `1mb` | Maximum JSON request payload size |
| `UPLOAD_DIR` | `uploads` | Directory for file uploads |

---

## GitLab Deployment and Reproducibility

### Repository Information

- **Repository URL**: `<add GitLab repository URL>`
- **Deployment URL**: `<add deployment URL if available>`

### Reproducible Deployment Process

The deployment is designed to be fully reproducible across different environments. To reproduce the deployment:

#### Step 1: Clone the Repository

```bash
git clone <GitLab repository URL>
cd adverse-event-intake-system
```

#### Step 2: Configure Environment Variables

Copy the example configuration and update with your deployment-specific values:

```bash
cp .env.example .env
```

Edit `.env` with a text editor and set `AUTH_SECRET` to a secure random value:

```bash
# Generate a secure random secret (Linux/macOS)
openssl rand -hex 32

# Or use Python
python3 -c "import secrets; print(secrets.token_hex(32))"
```

#### Step 3: Deploy Application

Build the Docker image and start all services:

```bash
docker compose up -d --build
```

This single command:
- Builds the Docker image from the provided Dockerfile
- Initialises the MongoDB container
- Starts the API service
- Creates persistent volumes for data durability

#### Step 4: Verify Deployment

Confirm all services are running:

```bash
docker compose ps
```

Expected output:
```
NAME                COMMAND              SERVICE    STATUS
adverse-event-...   "npm start"          api        Up (healthy)
adverse-event-...   "mongod"             mongo      Up
```

#### Step 5: Access Application

Once the `api` service shows `Up (healthy)`, the application is ready:

- **Web Application**: http://localhost:4000
- **API Endpoint**: http://localhost:4000/api

The health check takes approximately 30 seconds to complete on first startup.

---

## Deployment Steps

### Step 1: Clone the Repository

```bash
git clone <GitLab repository URL>
cd adverse-event-intake-system
```

### Step 2: Create Environment Configuration

Create a `.env` file in the project root directory:

```bash
cat > .env << EOF
# Required: Secure random secret for JWT authentication
# Generate with: openssl rand -hex 32
AUTH_SECRET=<your-secure-secret-key>

# Optional: Development user seeding
SEED_DEV_USERS=false
DEFAULT_ADMIN_EMAIL=admin@example.com
DEFAULT_ADMIN_PASSWORD=
DEFAULT_REVIEWER_EMAIL=reviewer@example.com
DEFAULT_REVIEWER_PASSWORD=
DEFAULT_REVIEWER2_EMAIL=reviewer2@example.com
DEFAULT_REVIEWER2_PASSWORD=
EOF
```

**Security Note**: Replace `<your-secure-secret-key>` with a randomly generated value:

```bash
# Linux/macOS
openssl rand -hex 32

# Python (cross-platform)
python3 -c "import secrets; print(secrets.token_hex(32))"
```

### Step 3: Build and Start Services

```bash
docker compose up -d --build
```

This command orchestrates the full deployment:
- Builds the application Docker image
- Creates and starts MongoDB container
- Creates and starts the API container
- Initialises persistent volumes

### Step 4: Verify Deployment Status

Check service status and health:

```bash
docker compose ps
```

### Step 5: Access the Application

Once the health check passes (approximately 30 seconds):

- **Application**: http://localhost:4000
- **API Server**: http://localhost:4000

### Step 6: Test API Connectivity

Verify the API is responding correctly:

```bash
curl http://localhost:4000/health
```

Expected response:
```json
{"status":"ok"}
```

---

## Managing the Deployment

### Viewing Application Logs

View logs from all services:

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f api
docker compose logs -f mongo
```

The `-f` flag streams logs in real-time (useful for debugging).

### Stopping Services

Gracefully stop all services while preserving data:

```bash
docker compose down
```

Data in persistent volumes is retained.

### Stopping and Removing All Data

**Warning**: This command permanently deletes the database and uploaded files.

```bash
docker compose down -v
```

### Restarting Services

Restart all services without rebuilding:

```bash
docker compose restart
```

### Rebuilding After Code Changes

Rebuild the Docker image and restart services:

```bash
docker compose up -d --build
```

---

## Troubleshooting

### API Container Fails to Start

**Problem**: The `api` service is not starting or crashes immediately.

**Solution**: Check the container logs:

```bash
docker compose logs api
```

**Common causes:**
- Missing `AUTH_SECRET` in `.env` file
- Port 4000 already in use on the host machine
- MongoDB has not finished initialising (wait 30 seconds and retry)

### MongoDB Connection Error

**Problem**: API cannot connect to MongoDB.

**Error message**: `Error: connect ECONNREFUSED 127.0.0.1:27017`

**Solution**:

```bash
# Verify MongoDB is running
docker compose ps mongo

# Check MongoDB logs
docker compose logs mongo

# Restart MongoDB
docker compose restart mongo

# Wait 10 seconds and restart API
docker compose restart api
```

### Health Check Failing

**Problem**: API service shows `Up (unhealthy)` status.

**Cause**: Health checks begin after 30-second startup delay. If still failing:

```bash
# View health check logs
docker compose logs api

# Manually test API
curl http://localhost:4000/health
```

### Port Already in Use

**Problem**: Error message indicates port 4000 is already in use.

**Solution**: Modify the port mapping in `docker-compose.yml`:

```yaml
api:
  ports:
    - "8000:4000"  # Access on http://localhost:8000 instead
```

Then restart services:

```bash
docker compose down
docker compose up -d
```

### Database Data Not Persisting

**Problem**: Data is lost after restarting containers.

**Verification**: Check that volumes are properly created:

```bash
docker volume ls | grep adverse
```

Expected output:
```
adverse-event-intake-system_mongo_data
adverse-event-intake-system_uploads_data
```

**Solution**: Ensure `docker-compose.yml` contains the volumes definition:

```yaml
volumes:
  mongo_data:
  uploads_data:
```

### Performing a Clean Rebuild

If issues persist after troubleshooting steps above:

```bash
# Stop all services and remove volumes
docker compose down -v

# Remove dangling images
docker image prune -f

# Rebuild from scratch
docker compose up -d --build

# Verify status
docker compose ps
```

---

## Production Deployment Considerations

For production deployments, consider the following enhancements:

### Environment Variables
- Use strong, randomly generated `AUTH_SECRET` values
- Store sensitive variables securely (e.g., GitLab CI/CD variables, secrets management systems)
- Update `CLIENT_URL` and `CLIENT_ORIGINS` to production domain URLs

### Network Security
- Use HTTPS/TLS with valid SSL certificates
- Set `COOKIE_SECURE=true` in production
- Set `COOKIE_SAME_SITE=strict` for stricter CSRF protection
- Restrict network access to port 4000 via firewall rules

### Database Security
- Enable MongoDB authentication with username/password
- Consider managed database services (MongoDB Atlas)
- Implement regular database backups
- Monitor database performance metrics

### Container Management
- Set memory and CPU resource limits in `docker-compose.yml`
- Implement health check monitoring and alerting
- Use container orchestration platforms (Kubernetes) for scaling
- Maintain Docker image security with regular updates

---

## Performance Optimization

### Resource Limits

Configure resource constraints in `docker-compose.yml`:

```yaml
services:
  api:
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '1'
        reservations:
          memory: 256M

  mongo:
    deploy:
      resources:
        limits:
          memory: 1G
        reservations:
          memory: 512M
```

### Monitor Resource Usage

View real-time container resource consumption:

```bash
docker stats
```

---

## Security Best Practices

1. **Authentication Secret**: Use a cryptographically secure random value (minimum 32 characters)
2. **Version Control**: Never commit `.env` file to GitLab; add it to `.gitignore`
3. **Network Access**: Restrict firewall access to port 4000 to authorised IPs only
4. **Encryption**: Enable HTTPS/TLS in production environments
5. **Database**: Secure MongoDB with authentication and access control policies
6. **Updates**: Keep Docker base images and dependencies updated
7. **Logging**: Monitor container logs for security events and anomalies

---

## Additional Resources

- [Docker Official Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [MongoDB Docker Official Image](https://hub.docker.com/_/mongo)
- [Node.js Docker Best Practices](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [OWASP Application Security Practices](https://owasp.org/)

---

## Support and Issues

For deployment issues or questions:

1. Review the **Troubleshooting** section above
2. Check container logs: `docker compose logs`
3. Verify environment configuration: `docker compose config`
4. Verify Docker installation: `docker --version && docker compose version`
5. Consult the application GitHub/GitLab repository for additional documentation

---

*Document Version: 1.0*  
*Last Updated: May 2026*  
*Suitable for: MERN Stack Project Submission*
