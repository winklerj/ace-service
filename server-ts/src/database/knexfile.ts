import type { Knex } from 'knex';
import dotenv from 'dotenv';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

// Get directory of this file for resolving migration paths
// In Jest environment, __dirname is available via globals
// In ESM runtime, we use import.meta.url
const currentDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : dirname(fileURLToPath(import.meta.url));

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
    directory: join(currentDir, 'migrations'),
    extension: 'ts',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: join(currentDir, 'seeds'),
    extension: 'ts',
  },
};

export default config;
