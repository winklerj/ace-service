# Configuration Guide

This guide documents all configuration options for the TypeScript ACE Service implementation.

## Environment Variables

### Required Variables

These variables MUST be set for the application to function:

| Variable | Description | Example |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key for LLM operations | `sk-proj-...` |

### Database Configuration

PostgreSQL connection settings. All have defaults suitable for local development:

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `POSTGRES_HOST` | PostgreSQL server hostname | `localhost` | No |
| `POSTGRES_PORT` | PostgreSQL server port | `5432` | No |
| `POSTGRES_USER` | PostgreSQL username | `postgres` | No |
| `POSTGRES_PASSWORD` | PostgreSQL password | `postgres` | No |
| `POSTGRES_DB` | Database name | `ace_service` | No |

**Important Notes:**
- DBOS uses the same PostgreSQL database configured by these variables
- The database URL is constructed as: `postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}`
- Both DBOS workflows and Knex migrations use this connection

### Server Configuration

Application server settings:

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | HTTP server port | `3000` | No |
| `NODE_ENV` | Environment mode (`development` or `production`) | `development` | No |

**Environment-Specific Behavior:**
- `development`: Debug log level, detailed error messages
- `production`: Info log level, sanitized error responses

## Database Configuration

### Database Setup

The application uses PostgreSQL with two main components:

1. **DBOS SDK**: Manages workflows, transactions, and state
2. **Knex**: Handles database migrations and schema management

Both use the same database connection configured via environment variables.

### Initialization

1. Ensure PostgreSQL is running and accessible
2. The database specified in `POSTGRES_DB` will be created by the init script if using Docker
3. Run migrations to create tables:
   ```bash
   npm run db:migrate
   ```

### Database Schema

The application creates the following tables:
- `playbooks`: Core playbook data with embeddings
- `bullets`: Individual bullet points with embeddings
- `episodes`: Learning episodes and trajectories
- `reflections`: Generated reflections from episodes
- DBOS system tables (automatically managed)

### Migration Commands

```bash
# Run all pending migrations
npm run db:migrate

# Rollback last migration batch
npm run db:rollback
```

Migrations are located in `src/database/migrations/`.

## Local Development

### Prerequisites

- Node.js 18+ or compatible runtime
- PostgreSQL 15+ (or use Docker)
- OpenAI API key

### Setup Steps

1. **Clone and install dependencies:**
   ```bash
   cd server-ts
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env and add your OPENAI_API_KEY
   ```

3. **Start PostgreSQL:**

   Option A - Using Docker:
   ```bash
   # From project root
   docker compose -f docker-compose.dev.yml up postgres
   ```

   Option B - Local PostgreSQL:
   ```bash
   # Ensure PostgreSQL is running
   # Create database if needed
   createdb ace_service
   ```

4. **Run migrations:**
   ```bash
   npm run db:migrate
   ```

5. **Start development server:**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000` (or the port specified in `PORT`).

### Development Tools

- **Hot reload**: `npm run dev` uses nodemon for automatic restarts
- **Type checking**: TypeScript compilation with `npm run build`
- **Linting**: `npm run lint` (ESLint)
- **Formatting**: `npm run format` (Prettier)
- **Testing**: `npm test` or `npm run test:watch`

### Database Management

```bash
# View database connection info
psql postgresql://postgres:postgres@localhost:5432/ace_service

# Common queries
\dt                    # List tables
\d+ playbooks          # Describe playbooks table
SELECT * FROM bullets; # Query bullets
```

## Production Deployment

### Environment Configuration

1. **Set all required environment variables:**
   - `OPENAI_API_KEY`: Production OpenAI API key
   - `NODE_ENV=production`: Enables production mode

2. **Database configuration:**
   - Set `POSTGRES_HOST` to production database hostname
   - Use strong passwords for `POSTGRES_PASSWORD`
   - Consider using connection pooling
   - Ensure SSL/TLS for database connections (configure in DBOS config)

3. **Server configuration:**
   - Set `PORT` as required by your hosting environment
   - Consider using a reverse proxy (nginx, Caddy)

### Build Process

```bash
# Install production dependencies only
npm ci --production

# Build TypeScript to JavaScript
npm run build

# Start production server
npm start
```

### Database Migrations

Always run migrations before starting the application:

```bash
NODE_ENV=production npm run db:migrate
```

### Docker Deployment

The TypeScript service can be containerized:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

### Health Checks

The DBOS framework provides built-in health endpoints:
- Health check endpoint available at `/dbos/health` (default DBOS behavior)

### Monitoring

In production mode:
- Log level set to `info` (less verbose than development)
- DBOS telemetry configured for production
- Consider adding external monitoring (DataDog, New Relic, etc.)

### Security Considerations

1. **Never commit `.env` files** - Use environment-specific configuration
2. **Use secrets management** - Consider AWS Secrets Manager, HashiCorp Vault, etc.
3. **Database security:**
   - Use strong passwords
   - Restrict network access
   - Enable SSL/TLS connections
   - Regular backups
4. **API key rotation** - Rotate OpenAI API keys periodically

## Differences from Python Version

The TypeScript implementation differs from the original Python version in several key ways:

### Architecture Changes

| Aspect | Python Version | TypeScript Version |
|--------|---------------|-------------------|
| **Workflow Engine** | Temporal | DBOS SDK |
| **Web Framework** | FastAPI | Hono |
| **Database ORM** | SQLAlchemy | Knex + DBOS |
| **Language** | Python 3.12+ | TypeScript/Node.js |
| **Package Manager** | uv | npm |

### Removed Dependencies

The TypeScript version **does NOT use**:
- **Temporal**: No separate Temporal server or worker process needed
- **Temporal SDK**: Workflow orchestration handled by DBOS
- Worker processes: DBOS manages execution within the application

### Environment Variables Removed

These Python environment variables are NOT used in TypeScript:
- `TEMPORAL_ADDRESS`: Not needed (no Temporal)
- `TEMPORAL_NAMESPACE`: Not needed (no Temporal)
- `DATABASE_URL`: Replaced with individual `POSTGRES_*` variables

### Simplified Deployment

**Python version requires:**
- PostgreSQL database
- Temporal server (requires PostgreSQL)
- API service
- Temporal worker service

**TypeScript version requires:**
- PostgreSQL database
- Single application service (API + workflows)

This results in:
- Fewer moving parts
- Simpler deployment
- Reduced infrastructure complexity
- Lower resource requirements

### Workflow Differences

**Python (Temporal):**
```python
# Workflows are separate from HTTP handlers
# Require worker process to execute
@workflow.defn
class LearnWorkflow:
    @workflow.run
    async def run(self, params):
        # Workflow logic
        pass
```

**TypeScript (DBOS):**
```typescript
// Workflows integrated with HTTP handlers
// Execute within the application process
@Workflow()
static async learnWorkflow(params) {
  // Workflow logic
}
```

### Database Connection

**Python:**
- Uses single `DATABASE_URL` environment variable
- SQLAlchemy ORM
- Alembic for migrations

**TypeScript:**
- Uses individual `POSTGRES_*` variables
- Knex query builder
- Knex migrations

### API Framework

**Python (FastAPI):**
- Automatic OpenAPI documentation
- Pydantic validation
- ASGI server (Uvicorn)

**TypeScript (Hono):**
- Lightweight, fast framework
- Zod validation
- Node.js HTTP server

### Compatibility

Despite architectural differences, the TypeScript version maintains:
- Compatible REST API endpoints
- Same database schema
- Equivalent functionality
- Similar configuration approach

The TypeScript migration eliminates the complexity of Temporal while maintaining all core ACE Service features through the DBOS SDK's workflow capabilities.
