# Testing Infrastructure

This directory contains the testing infrastructure for the ACE Service TypeScript implementation.

## Overview

The project uses Jest for testing with TypeScript support via ts-jest. The testing infrastructure is configured to work with or without a database connection.

## Configuration Files

- **jest.config.js**: Main Jest configuration with TypeScript preset and ESM support
- **setup.ts**: Test setup file that handles database lifecycle (migrations, cleanup)
- **knexfile.ts**: Test-specific Knex configuration for database migrations

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Database Setup

The test setup automatically:
1. Connects to the test database (configured via environment variables)
2. Runs migrations before all tests
3. Clears all tables before each test
4. Rolls back migrations after all tests

### Environment Variables

Configure your test database in `.env`:

```
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=ace_service_test
```

### Running Without Database

Tests will run even if the database is not available. The setup file exports a `dbAvailable` flag that you can use in your tests:

```typescript
import { db, dbAvailable } from '../tests/setup.js';

describe('My Feature', () => {
  it('should work with database', async () => {
    if (!dbAvailable) {
      console.log('Skipping test - database not available');
      return;
    }

    // Your database test here
  });
});
```

## Writing Tests

### Basic Test Structure

```typescript
import { describe, it, expect } from '@jest/globals';

describe('Feature Name', () => {
  it('should do something', () => {
    expect(1 + 1).toBe(2);
  });
});
```

### Database Tests

```typescript
import { describe, it, expect } from '@jest/globals';
import { db, dbAvailable } from '../tests/setup.js';

describe('Database Feature', () => {
  it('should insert and retrieve data', async () => {
    if (!dbAvailable) {
      console.log('Skipping test - database not available');
      return;
    }

    // Insert test data
    await db('playbooks').insert({
      name: 'Test Playbook',
      content: 'Test content',
    });

    // Query and assert
    const result = await db('playbooks').where({ name: 'Test Playbook' });
    expect(result).toHaveLength(1);
  });
});
```

## Test File Naming

- Test files should be named `*.test.ts` or `*.spec.ts`
- Place tests in `__tests__` directories or alongside source files
- Note: Tests using Node.js native test runner (not Jest) should be excluded in `jest.config.js`

## Coverage

Coverage reports are generated in the `coverage/` directory when running `npm run test:coverage`. The reports include:
- Text summary in console
- LCOV format for CI integration
- HTML report for detailed viewing

Open `coverage/index.html` in a browser to view the detailed coverage report.
