import knex from 'knex';
import config from './knexfile.js';

/**
 * Singleton Knex database client instance
 * Provides a shared connection pool for database access
 */
const db = knex(config);

export default db;
