# Docker Configuration for ACE Service (TypeScript)

This document describes the Docker setup for the TypeScript implementation of the ACE Service.

## Overview

The Docker configuration consists of:
1. **Multi-stage Dockerfile** - Optimized for production with separate build and runtime stages
2. **docker-compose.yml** - Simplified 2-service setup (PostgreSQL + API)

## Dockerfile Details

### Builder Stage
- Base image: `node:20-alpine`
- Installs all dependencies (including devDependencies)
- Compiles TypeScript to JavaScript
- Output: `/app/dist` directory

### Production Stage
- Base image: `node:20-alpine`
- Installs only production dependencies
- Copies compiled code from builder stage
- Runs as non-root user (`nodejs:nodejs`)
- Exposes port 3000
- Command: `node dist/index.js`

### Benefits
- **Multi-stage build**: Reduces final image size by excluding build tools and devDependencies
- **Security**: Runs as non-root user
- **Optimization**: Clean npm cache, only production dependencies

## docker-compose.yml Details

### Services

#### 1. postgres
- Image: `postgres:15-alpine`
- Port: 5432
- Health check: `pg_isready` command runs every 5 seconds
- Volume: Persistent data storage in `postgres_data`
- Environment variables configurable via `.env` file

#### 2. api
- Builds from `./server-ts/Dockerfile`
- Port: 3000
- Depends on: PostgreSQL health check
- Restart policy: `unless-stopped`
- Environment variables passed from `.env` file

### Key Features
- **Health checks**: API waits for PostgreSQL to be ready
- **Networking**: Services communicate via `ace-network`
- **Environment variables**: All configs via `.env` with sensible defaults
- **Persistent data**: PostgreSQL data persists in Docker volume

## Usage

### Prerequisites
- Docker and Docker Compose installed
- `.env` file in project root (see `.env.example`)

### Commands

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild and restart
docker-compose up -d --build

# Stop and remove volumes (WARNING: deletes data)
docker-compose down -v
```

### Environment Variables

Create a `.env` file in the project root:

```bash
# Database Configuration
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=ace_service

# Application Configuration
NODE_ENV=production
PORT=3000

# OpenAI API Key
OPENAI_API_KEY=your_openai_api_key_here
```

## Differences from Python Version

The Python implementation used 5 services:
1. PostgreSQL
2. Temporal Server
3. Temporal UI
4. API Server
5. Temporal Worker

The TypeScript implementation is simplified to 2 services:
1. PostgreSQL
2. API Server (using DBOS SDK instead of Temporal)

This reduces complexity while maintaining functionality through DBOS's built-in workflow orchestration.

## Development vs Production

### Development Mode

The project includes a complete development setup with hot reload support:

**Files:**
- `Dockerfile.dev` - Development Dockerfile (installs all dependencies, no build)
- `docker-compose.override.yml` - Automatically used by Docker Compose for dev overrides
- `.env.development` - Development environment variables template

**Features:**
- Hot reload with nodemon (watches `/app/src` directory)
- Volume mounts for instant code changes
- All dependencies installed (including devDependencies)
- Faster startup (no TypeScript compilation during container start)
- NODE_ENV=development

**Usage:**
```bash
# Start in development mode (uses docker-compose.override.yml automatically)
docker compose up

# View logs
docker compose logs -f api

# Rebuild after dependency changes
docker compose up --build

# Stop services
docker compose down
```

**How it works:**
- `docker-compose.yml` defines the base configuration
- `docker-compose.override.yml` automatically overrides settings for development
- Volume mounts sync your local `src/` files into the container
- nodemon detects changes and restarts the server automatically
- node_modules preserved from the image (via anonymous volume)

**Making Changes:**
1. Edit any file in `server-ts/src/`
2. Save the file
3. nodemon automatically restarts the server
4. Check logs: `docker compose logs -f api`

### Production Mode

For production deployments:

**Usage:**
```bash
# Ignore override file and use production Dockerfile
docker compose -f docker-compose.yml up -d

# Or rename/remove docker-compose.override.yml
mv docker-compose.override.yml docker-compose.override.yml.disabled
docker compose up -d
```

**Features:**
- Multi-stage build with optimized image size
- Only production dependencies included
- Pre-compiled TypeScript code
- Runs as non-root user
- Set `NODE_ENV=production`
- Use proper secrets management for `OPENAI_API_KEY`
- Consider using orchestration tools (Kubernetes, ECS, etc.)

## Troubleshooting

### Build Issues
```bash
# Clear Docker cache and rebuild
docker-compose build --no-cache
```

### Connection Issues
```bash
# Check service status
docker-compose ps

# Check logs for errors
docker-compose logs api
docker-compose logs postgres
```

### Database Issues
```bash
# Connect to PostgreSQL
docker-compose exec postgres psql -U postgres -d ace_service

# Run migrations manually
docker-compose exec api node -e "require('./dist/database/migrations')"
```

## Image Size Optimization

The multi-stage build significantly reduces image size:
- Builder stage: ~500MB (includes build tools, devDependencies)
- Final stage: ~150MB (only runtime dependencies and compiled code)

## Security Considerations

1. **Non-root user**: Application runs as `nodejs:nodejs` (UID 1001, GID 1001)
2. **Minimal base image**: Uses Alpine Linux for smaller attack surface
3. **No secrets in image**: All sensitive data via environment variables
4. **Health checks**: Ensures services are ready before accepting traffic
