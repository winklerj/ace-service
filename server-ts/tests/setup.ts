import { beforeAll, afterAll, beforeEach } from '@jest/globals';
import knex, { Knex } from 'knex';
import knexConfig from './knexfile.js';

let db: Knex;
let _dbAvailable = false;

// Export a getter function so tests check availability at runtime, not module load time
export function isDbAvailable(): boolean {
  return _dbAvailable;
}

// Keep dbAvailable export for backward compatibility (though the old testIf pattern still won't work)
export let dbAvailable = false;

/**
 * Setup database connection and run migrations before all tests
 */
beforeAll(async () => {
  // Create database connection
  db = knex(knexConfig);

  try {
    // Test database connection
    await db.raw('SELECT 1');

    // Run migrations to set up the test database schema
    await db.migrate.latest();
    _dbAvailable = true;
    dbAvailable = true;
    console.log('Database migrations completed successfully');
  } catch (error) {
    console.warn(
      'Database not available. Tests requiring database will be skipped.'
    );
    _dbAvailable = false;
    dbAvailable = false;
    // Don't throw error - allow tests that don't need DB to run
  }
});

/**
 * Clean up database tables before each test
 * This ensures each test starts with a clean state
 */
beforeEach(async () => {
  // Skip if database is not available
  if (!_dbAvailable) {
    return;
  }

  try {
    // Get all table names
    const tables = await db('pg_tables')
      .select('tablename')
      .where('schemaname', 'public')
      .whereNotIn('tablename', ['knex_migrations', 'knex_migrations_lock']);

    // Clear all tables except migration tracking tables
    for (const { tablename } of tables) {
      await db(tablename).del();
    }
  } catch (error) {
    console.error('Failed to clean database:', error);
    // Don't throw - allow tests to continue
  }
});

/**
 * Clean up database connection and rollback migrations after all tests
 */
afterAll(async () => {
  // Skip if database is not available
  if (!_dbAvailable) {
    if (db) {
      await db.destroy();
    }
    return;
  }

  try {
    // Optionally rollback all migrations to clean up test database
    // Comment out if you want to keep the schema for inspection
    await db.migrate.rollback(undefined, true);
    console.log('Database migrations rolled back successfully');
  } catch (error) {
    console.warn(
      'Failed to rollback migrations - database may not be available'
    );
  } finally {
    // Always destroy the database connection
    if (db) {
      await db.destroy();
      console.log('Database connection closed');
    }
  }
});

// Export db instance and availability flag for use in tests
export { db, dbAvailable };
