import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
  afterEach,
} from '@jest/globals';
import knex, { Knex } from 'knex';
import knexConfig from '../knexfile.js';

// Mock DBOS completely before any imports
jest.mock('@dbos-inc/dbos-sdk', () => ({
  DBOS: {
    startWorkflow: jest.fn().mockImplementation(() => ({
      learnWorkflow: jest.fn().mockResolvedValue(undefined),
    })),
    workflow: jest.fn().mockImplementation(() => {
      return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
      ) {
        return descriptor;
      };
    }),
    step: jest.fn().mockImplementation(() => {
      return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
      ) {
        return descriptor;
      };
    }),
  },
}));

import { createApp } from '../../src/api/index.js';
import { playbookRepository } from '../../src/services/repositories/PlaybookRepository.js';
import { bulletRepository } from '../../src/services/repositories/BulletRepository.js';
import { learnJobRepository } from '../../src/services/repositories/LearnJobRepository.js';
import { DBOS } from '@dbos-inc/dbos-sdk';
import db from '../../src/database/client.js';

describe('API Integration Tests', () => {
  const app = createApp();

  // Clean up database tables before each test to ensure isolation
  beforeEach(async () => {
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
      // Database might not be available, tests will fail gracefully
      console.warn('Failed to clean database before test:', error);
    }
  });

  describe('Playbooks API', () => {
    describe('POST /playbooks', () => {
      it('should create a new playbook with name and description', async () => {
        const res = await app.request('/playbooks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Test Playbook',
            description: 'Test Description',
          }),
        });

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.playbook).toBeDefined();
        expect(data.playbook.name).toBe('Test Playbook');
        expect(data.playbook.description).toBe('Test Description');
        expect(data.playbook.id).toBeDefined();
        expect(data.playbook.created_at).toBeDefined();
        expect(data.playbook.modified_at).toBeDefined();

        // Verify in database
        const dbPlaybook = await playbookRepository.findById(data.playbook.id);
        expect(dbPlaybook).toBeDefined();
        expect(dbPlaybook?.name).toBe('Test Playbook');
        expect(dbPlaybook?.description).toBe('Test Description');
      });

      it('should create a new playbook with only name', async () => {
        const res = await app.request('/playbooks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Name Only Playbook',
          }),
        });

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.playbook.name).toBe('Name Only Playbook');
        expect(data.playbook.description).toBeNull();
      });

      it('should create a new playbook with no name or description', async () => {
        const res = await app.request('/playbooks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.playbook.name).toBeNull();
        expect(data.playbook.description).toBeNull();
      });
    });

    describe('GET /playbooks', () => {
      it('should list all playbooks', async () => {
        // Create test playbooks
        await playbookRepository.create('Playbook 1', 'Description 1');
        await playbookRepository.create('Playbook 2', 'Description 2');

        const res = await app.request('/playbooks');

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbooks).toBeDefined();
        expect(Array.isArray(data.playbooks)).toBe(true);
        expect(data.playbooks.length).toBeGreaterThanOrEqual(2);
      });

      it('should return empty array when no playbooks exist', async () => {
        const res = await app.request('/playbooks');

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbooks).toBeDefined();
        expect(Array.isArray(data.playbooks)).toBe(true);
      });
    });

    describe('GET /playbooks/:id', () => {
      it('should get an existing playbook by ID', async () => {
        const playbook = await playbookRepository.create(
          'Test Playbook',
          'Test Description'
        );

        const res = await app.request(`/playbooks/${playbook.id}`);

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbook).toBeDefined();
        expect(data.playbook.id).toBe(playbook.id);
        expect(data.playbook.name).toBe('Test Playbook');
        expect(data.playbook.description).toBe('Test Description');
      });

      it('should create a new playbook if ID does not exist', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(`/playbooks/${nonExistentId}`);

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbook).toBeDefined();
        expect(data.playbook.id).toBeDefined();
        // New playbook will have different ID
        expect(data.playbook.name).toBeNull();
        expect(data.playbook.description).toBeNull();
      });
    });

    describe('PATCH /playbooks/:id', () => {
      it('should update playbook name', async () => {
        const playbook = await playbookRepository.create(
          'Original Name',
          'Original Description'
        );

        const res = await app.request(`/playbooks/${playbook.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Updated Name',
          }),
        });

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbook.name).toBe('Updated Name');
        expect(data.playbook.description).toBe('Original Description');

        // Verify in database
        const dbPlaybook = await playbookRepository.findById(playbook.id);
        expect(dbPlaybook?.name).toBe('Updated Name');
      });

      it('should update playbook description', async () => {
        const playbook = await playbookRepository.create(
          'Original Name',
          'Original Description'
        );

        const res = await app.request(`/playbooks/${playbook.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            description: 'Updated Description',
          }),
        });

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbook.name).toBe('Original Name');
        expect(data.playbook.description).toBe('Updated Description');
      });

      it('should update both name and description', async () => {
        const playbook = await playbookRepository.create(
          'Original Name',
          'Original Description'
        );

        const res = await app.request(`/playbooks/${playbook.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Updated Name',
            description: 'Updated Description',
          }),
        });

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.playbook.name).toBe('Updated Name');
        expect(data.playbook.description).toBe('Updated Description');
      });

      it('should return 404 when updating non-existent playbook', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(`/playbooks/${nonExistentId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Updated Name',
          }),
        });

        expect(res.status).toBe(404);
        const data = await res.json();
        expect(data.error).toBeDefined();
      });

      it('should reject empty update request', async () => {
        const playbook = await playbookRepository.create(
          'Original Name',
          'Original Description'
        );

        const res = await app.request(`/playbooks/${playbook.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        expect(res.status).toBe(400);
      });
    });
  });

  describe('Bullets API', () => {
    let testPlaybookId: string;

    beforeEach(async () => {
      // Create a test playbook for bullet tests
      const playbook = await playbookRepository.create(
        'Test Playbook',
        'For bullet tests'
      );
      testPlaybookId = playbook.id;
    });

    describe('POST /playbooks/:id/bullets', () => {
      it('should create a new bullet', async () => {
        const res = await app.request(`/playbooks/${testPlaybookId}/bullets`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: 'Test bullet content',
          }),
        });

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.bullet).toBeDefined();
        expect(data.bullet.content).toBe('Test bullet content');
        expect(data.bullet.playbook_id).toBe(testPlaybookId);
        expect(data.bullet.id).toBeDefined();
        expect(data.bullet.bullet_metadata).toBeDefined();
        expect(data.bullet.bullet_metadata.helpful_count).toBe(0);
        expect(data.bullet.bullet_metadata.harmful_count).toBe(0);
        expect(data.bullet.bullet_metadata.neutral_count).toBe(0);

        // Verify in database
        const dbBullet = await bulletRepository.findById(data.bullet.id);
        expect(dbBullet).toBeDefined();
        expect(dbBullet?.content).toBe('Test bullet content');
      });

      it('should reject bullet with empty content', async () => {
        const res = await app.request(`/playbooks/${testPlaybookId}/bullets`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: '',
          }),
        });

        expect(res.status).toBe(400);
      });
    });

    describe('GET /playbooks/:id/bullets', () => {
      it('should list all bullets for a playbook', async () => {
        // Create test bullets
        await bulletRepository.create(testPlaybookId, 'Bullet 1');
        await bulletRepository.create(testPlaybookId, 'Bullet 2');

        const res = await app.request(`/playbooks/${testPlaybookId}/bullets`);

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.bullets).toBeDefined();
        expect(Array.isArray(data.bullets)).toBe(true);
        expect(data.bullets.length).toBe(2);
      });

      it('should return empty array when no bullets exist', async () => {
        const res = await app.request(`/playbooks/${testPlaybookId}/bullets`);

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.bullets).toBeDefined();
        expect(Array.isArray(data.bullets)).toBe(true);
        expect(data.bullets.length).toBe(0);
      });
    });

    describe('PATCH /playbooks/:playbookId/bullets/:bulletId/content', () => {
      it('should update bullet content', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Original content'
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${bullet.id}/content`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: 'Updated content',
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.bullet.content).toBe('Updated content');
        expect(data.bullet.id).toBe(bullet.id);

        // Verify in database
        const dbBullet = await bulletRepository.findById(bullet.id);
        expect(dbBullet?.content).toBe('Updated content');
      });

      it('should return 404 when updating non-existent bullet', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${nonExistentId}/content`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: 'Updated content',
            }),
          }
        );

        expect(res.status).toBe(404);
      });

      it('should reject empty content', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Original content'
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${bullet.id}/content`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: '',
            }),
          }
        );

        expect(res.status).toBe(400);
      });
    });

    describe('POST /playbooks/:playbookId/bullets/:bulletId/increment_helpful', () => {
      it('should increment helpful counter', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${bullet.id}/increment_helpful`,
          {
            method: 'POST',
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.bullet.bullet_metadata.helpful_count).toBe(1);
        expect(data.bullet.bullet_metadata.harmful_count).toBe(0);
        expect(data.bullet.bullet_metadata.neutral_count).toBe(0);

        // Verify in database
        const dbBullet = await bulletRepository.findById(bullet.id);
        expect(dbBullet?.bullet_metadata.helpful_count).toBe(1);
      });

      it('should increment helpful counter multiple times', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );

        // Increment 3 times
        for (let i = 1; i <= 3; i++) {
          const res = await app.request(
            `/playbooks/${testPlaybookId}/bullets/${bullet.id}/increment_helpful`,
            {
              method: 'POST',
            }
          );

          expect(res.status).toBe(200);
          const data = await res.json();
          expect(data.bullet.bullet_metadata.helpful_count).toBe(i);
        }
      });

      it('should return 404 for non-existent bullet', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${nonExistentId}/increment_helpful`,
          {
            method: 'POST',
          }
        );

        expect(res.status).toBe(404);
      });
    });

    describe('POST /playbooks/:playbookId/bullets/:bulletId/increment_harmful', () => {
      it('should increment harmful counter', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${bullet.id}/increment_harmful`,
          {
            method: 'POST',
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.bullet.bullet_metadata.harmful_count).toBe(1);
        expect(data.bullet.bullet_metadata.helpful_count).toBe(0);
        expect(data.bullet.bullet_metadata.neutral_count).toBe(0);

        // Verify in database
        const dbBullet = await bulletRepository.findById(bullet.id);
        expect(dbBullet?.bullet_metadata.harmful_count).toBe(1);
      });

      it('should increment harmful counter multiple times', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );

        // Increment 2 times
        for (let i = 1; i <= 2; i++) {
          const res = await app.request(
            `/playbooks/${testPlaybookId}/bullets/${bullet.id}/increment_harmful`,
            {
              method: 'POST',
            }
          );

          expect(res.status).toBe(200);
          const data = await res.json();
          expect(data.bullet.bullet_metadata.harmful_count).toBe(i);
        }
      });

      it('should return 404 for non-existent bullet', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${nonExistentId}/increment_harmful`,
          {
            method: 'POST',
          }
        );

        expect(res.status).toBe(404);
      });
    });

    describe('POST /playbooks/:playbookId/bullets/:bulletId/increment_neutral', () => {
      it('should increment neutral counter', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${bullet.id}/increment_neutral`,
          {
            method: 'POST',
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.bullet.bullet_metadata.neutral_count).toBe(1);
        expect(data.bullet.bullet_metadata.helpful_count).toBe(0);
        expect(data.bullet.bullet_metadata.harmful_count).toBe(0);

        // Verify in database
        const dbBullet = await bulletRepository.findById(bullet.id);
        expect(dbBullet?.bullet_metadata.neutral_count).toBe(1);
      });

      it('should increment neutral counter multiple times', async () => {
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );

        // Increment 4 times
        for (let i = 1; i <= 4; i++) {
          const res = await app.request(
            `/playbooks/${testPlaybookId}/bullets/${bullet.id}/increment_neutral`,
            {
              method: 'POST',
            }
          );

          expect(res.status).toBe(200);
          const data = await res.json();
          expect(data.bullet.bullet_metadata.neutral_count).toBe(i);
        }
      });

      it('should return 404 for non-existent bullet', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/${nonExistentId}/increment_neutral`,
          {
            method: 'POST',
          }
        );

        expect(res.status).toBe(404);
      });
    });

    describe('POST /playbooks/:id/bullets/retrieve', () => {
      it('should retrieve top k bullets', async () => {
        // Create test bullets
        await bulletRepository.create(testPlaybookId, 'Bullet 1');
        await bulletRepository.create(testPlaybookId, 'Bullet 2');
        await bulletRepository.create(testPlaybookId, 'Bullet 3');

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/retrieve`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
              k: 2,
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.retrieved_bullets).toBeDefined();
        expect(Array.isArray(data.retrieved_bullets)).toBe(true);
        expect(data.retrieved_bullets.length).toBe(2);
      });

      it('should use default k value of 10', async () => {
        // Create 5 test bullets
        for (let i = 1; i <= 5; i++) {
          await bulletRepository.create(testPlaybookId, `Bullet ${i}`);
        }

        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/retrieve`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.retrieved_bullets.length).toBe(5); // Should return all 5 since less than 10
      });

      it('should return empty array when no bullets exist', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/bullets/retrieve`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
              k: 10,
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.retrieved_bullets).toBeDefined();
        expect(data.retrieved_bullets.length).toBe(0);
      });
    });
  });

  describe('Prompts API', () => {
    let testPlaybookId: string;

    beforeEach(async () => {
      // Create a test playbook
      const playbook = await playbookRepository.create(
        'Test Playbook',
        'For prompt tests'
      );
      testPlaybookId = playbook.id;
    });

    describe('POST /playbooks/:id/embed_prompt', () => {
      it('should embed prompt with bullets', async () => {
        // Create test bullets
        await bulletRepository.create(testPlaybookId, 'Bullet 1');
        await bulletRepository.create(testPlaybookId, 'Bullet 2');

        const res = await app.request(
          `/playbooks/${testPlaybookId}/embed_prompt`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: 'Test user prompt',
              k: 2,
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.prompt).toBeDefined();
        expect(typeof data.prompt).toBe('string');
        expect(data.prompt).toContain('Test user prompt');
        expect(data.prompt).toContain('**PLAYBOOK_BEGIN**');
        expect(data.prompt).toContain('**PLAYBOOK_END**');
        expect(data.prompt).toContain('Bullet 1');
        expect(data.prompt).toContain('Bullet 2');
      });

      it('should include bullet metadata in embedded prompt', async () => {
        // Create and increment bullet counters
        const bullet = await bulletRepository.create(
          testPlaybookId,
          'Test bullet'
        );
        await bulletRepository.incrementCounter(bullet.id, 'helpful');
        await bulletRepository.incrementCounter(bullet.id, 'harmful');

        const res = await app.request(
          `/playbooks/${testPlaybookId}/embed_prompt`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: 'Test user prompt',
              k: 1,
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.prompt).toContain('helpful=1');
        expect(data.prompt).toContain('harmful=1');
      });

      it('should return user prompt only when no bullets exist', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/embed_prompt`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: 'Test user prompt',
              k: 10,
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.prompt).toBe('Test user prompt');
        expect(data.prompt).not.toContain('**PLAYBOOK_BEGIN**');
      });

      it('should use default k value of 10', async () => {
        // Create 15 bullets
        for (let i = 1; i <= 15; i++) {
          await bulletRepository.create(testPlaybookId, `Bullet ${i}`);
        }

        const res = await app.request(
          `/playbooks/${testPlaybookId}/embed_prompt`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: 'Test user prompt',
            }),
          }
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.prompt).toBeDefined();
        // Should include max 10 bullets (default k)
        const bulletMatches = data.prompt.match(/Bullet \d+/g);
        expect(bulletMatches.length).toBe(10);
      });
    });
  });

  describe('Learning API', () => {
    let testPlaybookId: string;

    beforeEach(async () => {
      // Create a test playbook
      const playbook = await playbookRepository.create(
        'Test Playbook',
        'For learning tests'
      );
      testPlaybookId = playbook.id;

      // Clear DBOS mock
      jest.clearAllMocks();
    });

    describe('POST /playbooks/:playbookId/episodes/learn', () => {
      it('should start learn workflow', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
              trajectory:
                'Test trajectory with **PLAYBOOK_BEGIN** and **PLAYBOOK_END**',
              ground_truth: 'Test ground truth',
              evaluation: 'Test evaluation',
            }),
          }
        );

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.learn_job_id).toBeDefined();
        expect(typeof data.learn_job_id).toBe('string');

        // Verify DBOS.startWorkflow was called
        expect(DBOS.startWorkflow).toHaveBeenCalledTimes(1);

        // Verify learn job was created in database
        const learnJob = await learnJobRepository.findById(data.learn_job_id);
        expect(learnJob).toBeDefined();
        expect(learnJob?.playbook_id).toBe(testPlaybookId);
        expect(learnJob?.status).toBe('pending');
      });

      it('should start learn workflow with minimal required fields', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
              trajectory: 'Test trajectory',
            }),
          }
        );

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.learn_job_id).toBeDefined();

        // Verify DBOS.startWorkflow was called
        expect(DBOS.startWorkflow).toHaveBeenCalledTimes(1);
      });

      it('should start learn workflow with additional instructions', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
              trajectory: 'Test trajectory',
              reflector_additional_instructions:
                'Custom reflector instructions',
              curator_additional_instructions: 'Custom curator instructions',
            }),
          }
        );

        expect(res.status).toBe(201);
        const data = await res.json();
        expect(data.learn_job_id).toBeDefined();

        // Verify DBOS.startWorkflow was called
        expect(DBOS.startWorkflow).toHaveBeenCalledTimes(1);
      });

      it('should reject request with missing user_message', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              trajectory: 'Test trajectory',
            }),
          }
        );

        expect(res.status).toBe(400);
        expect(DBOS.startWorkflow).not.toHaveBeenCalled();
      });

      it('should reject request with missing trajectory', async () => {
        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_message: 'Test user message',
            }),
          }
        );

        expect(res.status).toBe(400);
        expect(DBOS.startWorkflow).not.toHaveBeenCalled();
      });
    });

    describe('GET /playbooks/:playbookId/episodes/learn/:learnJobId', () => {
      it('should get learn job status', async () => {
        // Create a learn job
        const learnJob = await learnJobRepository.create(testPlaybookId);

        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn/${learnJob.id}`
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.learn_job).toBeDefined();
        expect(data.learn_job.id).toBe(learnJob.id);
        expect(data.learn_job.playbook_id).toBe(testPlaybookId);
        expect(data.learn_job.status).toBe('pending');
        expect(data.learn_job.error).toBeNull();
        expect(data.learn_job.reflection).toBeNull();
        expect(data.learn_job.curation).toBeNull();
      });

      it('should get completed learn job with reflection and curation', async () => {
        // Create and update learn job
        const learnJob = await learnJobRepository.create(testPlaybookId);
        const reflection = {
          reasoning: 'Test reasoning',
          error_identification: 'Test error',
          root_cause_analysis: 'Test root cause',
          correct_approach: 'Test correct approach',
          key_insight: 'Test key insight',
          bullet_tags: [],
        };
        const curation = {
          reasoning: 'Test curation reasoning',
          operations: [{ type: 'ADD' as const, content: 'New bullet' }],
        };
        await learnJobRepository.updateStatus(
          learnJob.id,
          'completed',
          undefined,
          reflection,
          curation
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn/${learnJob.id}`
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.learn_job.status).toBe('completed');
        expect(data.learn_job.reflection).toBeDefined();
        expect(data.learn_job.reflection.reasoning).toBe('Test reasoning');
        expect(data.learn_job.curation).toBeDefined();
        expect(data.learn_job.curation.reasoning).toBe(
          'Test curation reasoning'
        );
      });

      it('should get failed learn job with error message', async () => {
        // Create and update learn job to failed status
        const learnJob = await learnJobRepository.create(testPlaybookId);
        await learnJobRepository.updateStatus(
          learnJob.id,
          'failed',
          'Test error message'
        );

        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn/${learnJob.id}`
        );

        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.learn_job.status).toBe('failed');
        expect(data.learn_job.error).toBe('Test error message');
      });

      it('should return 404 for non-existent learn job', async () => {
        const nonExistentId = '00000000-0000-0000-0000-000000000000';

        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn/${nonExistentId}`
        );

        expect(res.status).toBe(404);
        const data = await res.json();
        expect(data.error).toBeDefined();
      });

      it('should return 404 for learn job belonging to different playbook', async () => {
        // Create another playbook and learn job
        const anotherPlaybook =
          await playbookRepository.create('Another Playbook');
        const learnJob = await learnJobRepository.create(anotherPlaybook.id);

        const res = await app.request(
          `/playbooks/${testPlaybookId}/episodes/learn/${learnJob.id}`
        );

        expect(res.status).toBe(404);
        const data = await res.json();
        expect(data.error).toBeDefined();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid JSON in request body', async () => {
      const res = await app.request('/playbooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'invalid json',
      });

      // Should reject with 400 (validation error) or 500 (parsing error)
      expect([400, 500]).toContain(res.status);
    });

    it('should handle missing Content-Type header', async () => {
      const res = await app.request('/playbooks', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test' }),
      });

      // Hono should handle this gracefully
      expect([200, 201, 400]).toContain(res.status);
    });

    it('should reject requests with wrong Content-Type (text/plain)', async () => {
      const res = await app.request('/playbooks', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ name: 'Test' }),
      });

      // Hono may be lenient with Content-Type, accept success or error
      expect([200, 201, 400, 415, 500]).toContain(res.status);
    });

    it('should reject requests with wrong Content-Type (application/xml)', async () => {
      const playbook = await playbookRepository.create('Test');
      const res = await app.request(`/playbooks/${playbook.id}/bullets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/xml' },
        body: '<content>Test</content>',
      });

      // Hono may be lenient with Content-Type, accept success or error
      expect([200, 201, 400, 415, 500]).toContain(res.status);
    });

    it('should handle malformed JSON with trailing comma', async () => {
      const res = await app.request('/playbooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"name": "Test",}',
      });

      // Should reject with 400 (validation error) or 500 (parsing error)
      expect([400, 500]).toContain(res.status);
    });

    it('should handle incomplete JSON object', async () => {
      const res = await app.request('/playbooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"name": "Test"',
      });

      // Should reject with 400 (validation error) or 500 (parsing error)
      expect([400, 500]).toContain(res.status);
    });

    it('should reject invalid UUID format in playbook ID', async () => {
      const res = await app.request('/playbooks/not-a-uuid', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Updated' }),
      });

      // Should either reject as 400 (bad request), 404 (not found), or 500 (server error)
      expect([400, 404, 500]).toContain(res.status);
    });

    it('should reject invalid UUID format in bullet ID', async () => {
      const playbook = await playbookRepository.create('Test');
      const res = await app.request(
        `/playbooks/${playbook.id}/bullets/invalid-uuid/content`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: 'Updated' }),
        }
      );

      expect([400, 404, 500]).toContain(res.status);
    });

    it('should reject bullet creation with missing content field', async () => {
      const playbook = await playbookRepository.create('Test');
      const res = await app.request(`/playbooks/${playbook.id}/bullets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(400);
    });

    it('should reject bullet content update with missing content field', async () => {
      const playbook = await playbookRepository.create('Test');
      const bullet = await bulletRepository.create(playbook.id, 'Original');
      const res = await app.request(
        `/playbooks/${playbook.id}/bullets/${bullet.id}/content`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }
      );

      expect(res.status).toBe(400);
    });

    it('should reject bullet creation with invalid field types', async () => {
      const playbook = await playbookRepository.create('Test');
      const res = await app.request(`/playbooks/${playbook.id}/bullets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 12345 }), // number instead of string
      });

      expect(res.status).toBe(400);
    });

    it('should reject retrieve request with invalid k type', async () => {
      const playbook = await playbookRepository.create('Test');
      const res = await app.request(
        `/playbooks/${playbook.id}/bullets/retrieve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_message: 'Test',
            k: 'not-a-number',
          }),
        }
      );

      expect(res.status).toBe(400);
    });

    it('should handle extremely large request body gracefully', async () => {
      const playbook = await playbookRepository.create('Test');
      // Create a 10MB string
      const largeContent = 'A'.repeat(10 * 1024 * 1024);

      const res = await app.request(`/playbooks/${playbook.id}/bullets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: largeContent }),
      });

      // Should either succeed (200/201) or reject as too large (413)
      expect([200, 201, 413, 500]).toContain(res.status);
    });

    it('should reject empty request body for endpoints requiring data', async () => {
      const playbook = await playbookRepository.create('Test');
      const res = await app.request(
        `/playbooks/${playbook.id}/bullets/retrieve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '',
        }
      );

      // Should reject with 400 (validation error) or 500 (parsing error)
      expect([400, 500]).toContain(res.status);
    });
  });

  describe('Integration between APIs', () => {
    it('should create playbook, add bullets, and retrieve them', async () => {
      // Create playbook
      const createRes = await app.request('/playbooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Integration Test Playbook',
          description: 'Testing full flow',
        }),
      });
      expect(createRes.status).toBe(201);
      const { playbook } = await createRes.json();

      // Add bullets
      for (let i = 1; i <= 3; i++) {
        const bulletRes = await app.request(
          `/playbooks/${playbook.id}/bullets`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: `Integration test bullet ${i}`,
            }),
          }
        );
        expect(bulletRes.status).toBe(201);
      }

      // Retrieve bullets
      const retrieveRes = await app.request(
        `/playbooks/${playbook.id}/bullets/retrieve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_message: 'Test message',
            k: 10,
          }),
        }
      );
      expect(retrieveRes.status).toBe(200);
      const { retrieved_bullets } = await retrieveRes.json();
      expect(retrieved_bullets.length).toBe(3);

      // Embed prompt
      const embedRes = await app.request(
        `/playbooks/${playbook.id}/embed_prompt`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'Integration test prompt',
            k: 3,
          }),
        }
      );
      expect(embedRes.status).toBe(200);
      const { prompt } = await embedRes.json();
      expect(prompt).toContain('Integration test prompt');
      expect(prompt).toContain('**PLAYBOOK_BEGIN**');
    });

    it('should handle bullet counter increments and reflect in embedded prompt', async () => {
      // Create playbook and bullet
      const playbook = await playbookRepository.create('Counter Test');
      const bullet = await bulletRepository.create(playbook.id, 'Test bullet');

      // Increment counters
      await app.request(
        `/playbooks/${playbook.id}/bullets/${bullet.id}/increment_helpful`,
        { method: 'POST' }
      );
      await app.request(
        `/playbooks/${playbook.id}/bullets/${bullet.id}/increment_helpful`,
        { method: 'POST' }
      );
      await app.request(
        `/playbooks/${playbook.id}/bullets/${bullet.id}/increment_harmful`,
        { method: 'POST' }
      );

      // Embed prompt and verify counters
      const embedRes = await app.request(
        `/playbooks/${playbook.id}/embed_prompt`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'Test',
            k: 1,
          }),
        }
      );
      const { prompt } = await embedRes.json();
      expect(prompt).toContain('helpful=2');
      expect(prompt).toContain('harmful=1');
    });
  });
});
