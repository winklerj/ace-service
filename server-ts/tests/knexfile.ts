import type { Knex } from 'knex';
import dotenv from 'dotenv';
import { join } from 'path';

dotenv.config();

/**
 * Test-specific Knex configuration
 * Uses __dirname which is available in Jest environment
 */
const config: Knex.Config = {
  client: 'postgresql',
  connection: {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    user: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || 'postgres',
    database: process.env.POSTGRES_DB || 'ace_service',
  },
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    directory: join(__dirname, '..', 'src', 'database', 'migrations'),
    extension: 'ts',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: join(__dirname, '..', 'src', 'database', 'seeds'),
    extension: 'ts',
  },
};

export default config;
