# ACE Service (TypeScript)

A TypeScript implementation of the Autonomous Cognitive Entity (ACE) Service - an intelligent system that learns from experience and maintains adaptive playbooks through AI-powered workflows.

## Overview

The ACE Service enables AI agents to continuously improve through a learning loop that:
- Reflects on agent trajectories and outcomes
- Curates knowledge into actionable bullet points
- Maintains living playbooks that evolve with experience
- Enriches future prompts with relevant learned knowledge

This TypeScript implementation uses modern web technologies and workflow orchestration to provide a robust, production-ready service.

## Features

- **DBOS Workflow Orchestration**: Durable, reliable workflow execution without external dependencies
- **Hono Web Framework**: Fast, lightweight HTTP API with TypeScript-first design
- **PostgreSQL Database**: Robust data persistence with vector embeddings
- **OpenAI Integration**: LLM-powered reflection and curation
- **Type Safety**: Full TypeScript coverage with Zod validation
- **Repository Pattern**: Clean separation of concerns with testable data access layer

## Quick Start

### Prerequisites

- **Node.js** 18+ or compatible runtime
- **PostgreSQL** 15+ (or use Docker)
- **OpenAI API Key** for LLM operations

### Development Setup

1. **Navigate to the TypeScript server directory:**
   ```bash
   cd server-ts
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set your OpenAI API key:
   ```env
   OPENAI_API_KEY=sk-...
   ```

   Database defaults are suitable for local development. See [CONFIG.md](CONFIG.md) for all options.

4. **Start PostgreSQL** (choose one option):

   **Option A - Using Docker:**
   ```bash
   # From project root
   docker compose -f docker-compose.dev.yml up postgres
   ```

   **Option B - Local PostgreSQL:**
   ```bash
   # Ensure PostgreSQL is running
   createdb ace_service
   ```

5. **Run database migrations:**
   ```bash
   npm run db:migrate
   ```

6. **Start the development server:**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000` (or the port specified in `PORT`).

### Docker Development

Run the entire stack with Docker Compose:

```bash
# From project root
docker compose -f docker-compose.dev.yml up
```

See [DOCKER.md](DOCKER.md) for detailed Docker deployment instructions.

## API Endpoints

### Playbooks

Playbooks are collections of learned knowledge organized around specific tasks or domains.

#### List Playbooks
```http
GET /playbooks
```
Returns all playbooks in the system.

#### Create Playbook
```http
POST /playbooks
Content-Type: application/json

{
  "name": "string",
  "description": "string"
}
```
Creates a new playbook. Returns `201 Created` with the playbook object.

#### Get Playbook
```http
GET /playbooks/:id
```
Retrieves a playbook by ID. Creates it if it doesn't exist (get-or-create pattern).

#### Update Playbook
```http
PATCH /playbooks/:id
Content-Type: application/json

{
  "name": "string (optional)",
  "description": "string (optional)"
}
```
Updates playbook metadata. Returns `404 Not Found` if playbook doesn't exist.

#### Embed Prompt
```http
POST /playbooks/:playbookId/embed_prompt
Content-Type: application/json

{
  "prompt": "string",
  "k": 10
}
```
Enriches a user prompt with top K most relevant bullets from the playbook. Returns the enriched prompt ready for LLM consumption.

### Bullets

Bullets are individual knowledge items within a playbook, each with semantic embeddings and usage tracking.

#### List Bullets
```http
GET /playbooks/:playbookId/bullets
```
Returns all bullets for a specific playbook.

#### Create Bullet
```http
POST /playbooks/:playbookId/bullets
Content-Type: application/json

{
  "content": "string"
}
```
Creates a new bullet in the playbook. Automatically generates embeddings. Returns `201 Created`.

#### Update Bullet Content
```http
PATCH /playbooks/:playbookId/bullets/:bulletId/content
Content-Type: application/json

{
  "content": "string"
}
```
Updates bullet content and regenerates embeddings. Returns `404 Not Found` if bullet doesn't exist.

#### Increment Feedback Counters
```http
POST /playbooks/:playbookId/bullets/:bulletId/increment_helpful
POST /playbooks/:playbookId/bullets/:bulletId/increment_harmful
POST /playbooks/:playbookId/bullets/:bulletId/increment_neutral
```
Increments the respective feedback counter for a bullet. Used to track bullet effectiveness over time.

#### Retrieve Top K Bullets
```http
POST /playbooks/:playbookId/bullets/retrieve
Content-Type: application/json

{
  "k": 10
}
```
Retrieves the top K bullets for the playbook based on relevance and feedback scores.

### Learning

The learning workflow processes agent trajectories and updates playbooks with new knowledge.

#### Start Learn Workflow
```http
POST /playbooks/:playbookId/episodes/learn
Content-Type: application/json

{
  "user_message": "string",
  "trajectory": "string",
  "ground_truth": "string (optional)",
  "evaluation": "string (optional)",
  "reflector_additional_instructions": "string (optional)",
  "curator_additional_instructions": "string (optional)"
}
```
Starts an asynchronous learning workflow that:
1. Extracts the retrieved playbook from the trajectory
2. Reflects on the run with the Reflector LLM
3. Curates playbook changes with the Curator LLM
4. Applies operations (ADD/UPDATE/TAG/REMOVE bullets)

Returns `201 Created` with a `learn_job_id` to track progress.

#### Get Learn Job Status
```http
GET /playbooks/:playbookId/episodes/learn/:learnJobId
```
Returns the current status of a learning job:
- **pending**: Job created, not yet started
- **running**: Workflow in progress
- **completed**: Workflow finished successfully
- **failed**: Workflow encountered an error

Response includes reflection and curation results when completed.

### Health Check
```http
GET /health
```
Returns service health status and timestamp.

## Architecture

### Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.9+
- **Web Framework**: Hono 4.x
- **Workflow Engine**: DBOS SDK 2.x
- **Database**: PostgreSQL 15+
- **Query Builder**: Knex 3.x
- **Validation**: Zod 3.x
- **AI/ML**: OpenAI API

### Project Structure

```
server-ts/
├── src/
│   ├── api/                  # HTTP API layer
│   │   ├── index.ts          # App creation and middleware
│   │   └── routes/           # Route handlers
│   │       ├── playbooks.ts  # Playbook CRUD endpoints
│   │       ├── bullets.ts    # Bullet CRUD endpoints
│   │       └── learning.ts   # Learning workflow endpoints
│   │
│   ├── config/               # Application configuration
│   │   └── dbos.config.ts    # DBOS configuration
│   │
│   ├── database/             # Database layer
│   │   ├── client.ts         # PostgreSQL client
│   │   ├── knexfile.ts       # Knex configuration
│   │   ├── migrations/       # Database schema migrations
│   │   └── seeds/            # Database seed data
│   │
│   ├── prompts/              # LLM prompt templates
│   │   ├── generator.ts      # Prompt enrichment templates
│   │   ├── reflector.ts      # Reflection prompt templates
│   │   └── curator.ts        # Curation prompt templates
│   │
│   ├── schemas/              # Data validation and types
│   │   ├── api.ts            # API request/response schemas
│   │   ├── models.ts         # Database model types
│   │   ├── validation.ts     # Common validation schemas
│   │   └── llm.ts            # LLM-specific schemas
│   │
│   ├── services/             # Business logic
│   │   ├── dbos.ts           # DBOS initialization
│   │   ├── openai-client.ts  # OpenAI API client
│   │   └── repositories/     # Data access layer
│   │       ├── PlaybookRepository.ts
│   │       ├── BulletRepository.ts
│   │       └── LearnJobRepository.ts
│   │
│   ├── workflows/            # DBOS workflows
│   │   ├── LearnWorkflow.ts  # Main learning workflow
│   │   ├── steps/            # Workflow step functions
│   │   │   ├── playbook-step.ts
│   │   │   ├── reflector-step.ts
│   │   │   ├── curator-step.ts
│   │   │   └── apply-curation-step.ts
│   │   └── utils/            # Workflow utilities
│   │       ├── trajectory-parser.ts
│   │       ├── workflow-types.ts
│   │       └── workflow-helpers.ts
│   │
│   └── index.ts              # Application entry point
│
├── .env.example              # Example environment variables
├── package.json              # NPM package configuration
├── tsconfig.json             # TypeScript configuration
├── nodemon.json              # Development auto-reload config
├── CONFIG.md                 # Configuration documentation
├── DOCKER.md                 # Docker deployment guide
└── README.md                 # This file
```

### Key Design Patterns

**Repository Pattern**: Data access abstracted through repository classes for testability and maintainability.

**DBOS Workflows**: Durable execution with automatic retries, state management, and failure recovery.

**Middleware Pipeline**: Request logging, CORS, error handling applied consistently across all routes.

**Type-Safe Validation**: Zod schemas validate all incoming data and generate TypeScript types.

## Development

### Available Scripts

#### Development
```bash
npm run dev              # Start development server with hot reload
npm run build            # Compile TypeScript to JavaScript
npm start                # Run compiled production server
npm run clean            # Remove build artifacts
```

#### Code Quality
```bash
npm run lint             # Run ESLint
npm run format           # Format code with Prettier
npm run format:check     # Check code formatting without changes
```

#### Testing
```bash
npm test                 # Run test suite
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate test coverage report
```

#### Database Management
```bash
npm run db:migrate       # Run pending migrations
npm run db:rollback      # Rollback last migration batch
npm run db:seed          # Run database seeds
```

### Development Workflow

1. **Make changes** to TypeScript files in `src/`
2. **Hot reload** automatically restarts the server (via nodemon)
3. **Write tests** in `__tests__` directories next to code
4. **Run linter** to catch issues: `npm run lint`
5. **Format code** before committing: `npm run format`
6. **Test changes**: `npm test`

### Database Migrations

Migrations are managed by Knex and located in `src/database/migrations/`.

**Create a new migration:**
```bash
NODE_OPTIONS='--import tsx' npx knex migrate:make migration_name --knexfile src/database/knexfile.ts
```

**Migration structure:**
```typescript
import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Apply changes (create tables, add columns, etc.)
}

export async function down(knex: Knex): Promise<void> {
  // Rollback changes
}
```

### Adding New Endpoints

1. **Define schema** in `src/schemas/api.ts`
2. **Create route handler** in `src/api/routes/`
3. **Register route** in `src/api/index.ts`
4. **Add repository method** if needed in `src/services/repositories/`
5. **Write tests** for the new endpoint

## Testing

The project uses Jest for testing with TypeScript support via ts-jest.

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Structure

Tests are co-located with source files in `__tests__` directories:
```
src/
└── workflows/
    └── utils/
        ├── trajectory-parser.ts
        └── __tests__/
            └── trajectory-parser.test.ts
```

### Writing Tests

```typescript
import { describe, expect, test } from '@jest/globals';

describe('MyFunction', () => {
  test('should do something', () => {
    expect(myFunction()).toBe(expected);
  });
});
```

## Differences from Python Version

This TypeScript implementation differs from the original Python version in several key architectural decisions. For a comprehensive comparison, see the [MIGRATION_GUIDE.md](../MIGRATION_GUIDE.md) in the project root.

### Key Differences

| Aspect | Python Version | TypeScript Version |
|--------|---------------|-------------------|
| **Workflow Engine** | Temporal (separate server) | DBOS SDK (integrated) |
| **Web Framework** | FastAPI | Hono |
| **Database ORM** | SQLAlchemy | Knex |
| **Deployment Complexity** | 4 services | 2 services |

### Advantages of TypeScript Version

- **Simplified Deployment**: No separate Temporal server required
- **Fewer Dependencies**: Single application process handles API + workflows
- **Type Safety**: Full TypeScript coverage with compile-time checks
- **Faster Startup**: No worker processes to coordinate
- **Lower Resource Usage**: Fewer moving parts = less overhead

### Maintained Compatibility

Despite architectural changes, the TypeScript version maintains:
- Compatible REST API endpoints
- Same database schema
- Equivalent functionality
- Similar configuration approach

## Environment Variables

All configuration is managed through environment variables. The `.env.example` file provides defaults suitable for local development.

### Quick Reference

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `OPENAI_API_KEY` | OpenAI API key | - | Yes |
| `POSTGRES_HOST` | PostgreSQL hostname | `localhost` | No |
| `POSTGRES_PORT` | PostgreSQL port | `5432` | No |
| `POSTGRES_USER` | PostgreSQL username | `postgres` | No |
| `POSTGRES_PASSWORD` | PostgreSQL password | `postgres` | No |
| `POSTGRES_DB` | Database name | `ace_service` | No |
| `PORT` | HTTP server port | `3000` | No |
| `NODE_ENV` | Environment mode | `development` | No |

For detailed configuration instructions, including production deployment and security considerations, see [CONFIG.md](CONFIG.md).

## Contributing

When contributing to this codebase, please follow these principles:

1. **Single Responsibility**: Functions and methods should have one purpose
2. **SOLID Principles**: Follow SOLID design principles when designing code
3. **DRY Principle**: Don't repeat yourself - avoid code duplication
4. **Type Safety**: Leverage TypeScript's type system fully
5. **Test Coverage**: Write tests for new functionality
6. **Code Quality**: Run linter and formatter before committing

## License

See root LICENSE file for license information.
