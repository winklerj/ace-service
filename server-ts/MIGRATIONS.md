# Database Migrations

This document explains the database migration and seeding setup for the ACE Service TypeScript implementation.

## Overview

The project uses Knex.js for database migrations and seeding. Migrations run automatically when the Docker container starts, ensuring the database schema is always up-to-date.

## NPM Scripts

The following scripts are available in `package.json`:

- `npm run db:migrate` - Run all pending migrations
- `npm run db:rollback` - Rollback the last batch of migrations
- `npm run db:seed` - Run database seeds

## Docker Setup

When the Docker container starts, the `scripts/docker-db-setup.sh` script runs automatically:

1. Waits for PostgreSQL to be ready using `pg_isready`
2. Runs all pending migrations
3. If `NODE_ENV=development`, runs database seeds
4. Starts the application server

## Configuration

Database configuration is set via environment variables:

- `POSTGRES_HOST` - Database host (default: postgres)
- `POSTGRES_PORT` - Database port (default: 5432)
- `POSTGRES_USER` - Database user (default: postgres)
- `POSTGRES_PASSWORD` - Database password (default: postgres)
- `POSTGRES_DB` - Database name (default: ace_service)
- `NODE_ENV` - Environment (production/development)

## Migration Files

Migrations are located in `src/database/migrations/`:

- `001_create_playbooks_table.ts` - Creates playbooks table
- `002_create_bullets_table.ts` - Creates bullets table with foreign key to playbooks
- `003_create_learn_jobs_table.ts` - Creates learn_jobs table with foreign key to playbooks

## Seed Files

Seeds are located in `src/database/seeds/`:

- `001_sample_data.ts` - Inserts sample playbooks and bullets for development

Seeds only run when `NODE_ENV=development` to prevent accidental data insertion in production.

## Manual Migration Commands

To run migrations locally (outside Docker):

```bash
cd server-ts
npm run db:migrate
```

To rollback migrations:

```bash
npm run db:rollback
```

To seed the database:

```bash
npm run db:seed
```

## Troubleshooting

If migrations fail to run:

1. Check that the database is accessible
2. Verify environment variables are set correctly
3. Check Docker logs: `docker logs ace-api-ts`
4. Ensure migrations are properly formatted TypeScript files

## Adding New Migrations

To create a new migration:

```bash
cd server-ts
npx knex migrate:make migration_name --knexfile src/database/knexfile.ts
```

This will create a new timestamped migration file in `src/database/migrations/`.
