/**
 * Database Constraint Violation Tests
 * Tests that database constraints are properly enforced
 */

import { describe, it, expect, beforeEach } from '@jest/globals';
import { playbookRepository } from '../../src/services/repositories/PlaybookRepository.js';
import { bulletRepository } from '../../src/services/repositories/BulletRepository.js';
import { learnJobRepository } from '../../src/services/repositories/LearnJobRepository.js';
import { db, isDbAvailable } from '../setup.js';
import { randomUUID } from 'crypto';

describe('Database Constraint Violation Tests', () => {
  // Helper function to conditionally run tests based on DB availability
  const testIf = (name: string, fn: () => Promise<void>) => {
    it(name, async () => {
      if (!isDbAvailable()) {
        console.log(`Skipping test "${name}" - database not available`);
        return;
      }
      await fn();
    });
  };

  describe('Foreign Key Constraints', () => {
    testIf(
      'should prevent creating bullet with non-existent playbook_id',
      async () => {
        const invalidPlaybookId = randomUUID();

        await expect(
          bulletRepository.create(invalidPlaybookId, 'Test bullet')
        ).rejects.toThrow();

        // Verify no bullet was created
        const bullets = await db('bullets')
          .where({ playbook_id: invalidPlaybookId })
          .select('*');
        expect(bullets).toHaveLength(0);
      }
    );

    testIf(
      'should prevent creating learn_job with non-existent playbook_id',
      async () => {
        const invalidPlaybookId = randomUUID();

        await expect(
          learnJobRepository.create(invalidPlaybookId)
        ).rejects.toThrow();

        // Verify no job was created
        const jobs = await db('learn_jobs')
          .where({ playbook_id: invalidPlaybookId })
          .select('*');
        expect(jobs).toHaveLength(0);
      }
    );

    testIf(
      'should prevent updating bullet with non-existent playbook_id',
      async () => {
        const playbook = await playbookRepository.create('Test Playbook');
        const bullet = await bulletRepository.create(
          playbook.id,
          'Test bullet'
        );

        const invalidPlaybookId = randomUUID();

        await expect(
          db('bullets')
            .where({ id: bullet.id })
            .update({ playbook_id: invalidPlaybookId })
        ).rejects.toThrow();

        // Verify bullet still has original playbook_id
        const unchanged = await bulletRepository.findById(bullet.id);
        expect(unchanged?.playbook_id).toBe(playbook.id);
      }
    );
  });

  describe('Cascade Deletes', () => {
    testIf(
      'should cascade delete bullets when playbook is deleted',
      async () => {
        const playbook = await playbookRepository.create('Test Playbook');
        const bullet1 = await bulletRepository.create(playbook.id, 'Bullet 1');
        const bullet2 = await bulletRepository.create(playbook.id, 'Bullet 2');

        // Delete the playbook
        await db('playbooks').where({ id: playbook.id }).delete();

        // Verify bullets are deleted
        const deletedBullet1 = await bulletRepository.findById(bullet1.id);
        const deletedBullet2 = await bulletRepository.findById(bullet2.id);

        expect(deletedBullet1).toBeNull();
        expect(deletedBullet2).toBeNull();
      }
    );

    testIf(
      'should cascade delete learn_jobs when playbook is deleted',
      async () => {
        const playbook = await playbookRepository.create('Test Playbook');
        const job1 = await learnJobRepository.create(playbook.id);
        const job2 = await learnJobRepository.create(playbook.id);

        // Delete the playbook
        await db('playbooks').where({ id: playbook.id }).delete();

        // Verify jobs are deleted
        const deletedJob1 = await learnJobRepository.findById(job1.id);
        const deletedJob2 = await learnJobRepository.findById(job2.id);

        expect(deletedJob1).toBeNull();
        expect(deletedJob2).toBeNull();
      }
    );

    testIf(
      'should cascade delete both bullets and learn_jobs when playbook is deleted',
      async () => {
        const playbook = await playbookRepository.create('Test Playbook');
        const bullet = await bulletRepository.create(playbook.id, 'Bullet');
        const job = await learnJobRepository.create(playbook.id);

        // Delete the playbook
        await db('playbooks').where({ id: playbook.id }).delete();

        // Verify both are deleted
        const deletedBullet = await bulletRepository.findById(bullet.id);
        const deletedJob = await learnJobRepository.findById(job.id);

        expect(deletedBullet).toBeNull();
        expect(deletedJob).toBeNull();
      }
    );
  });

  describe('NOT NULL Constraints', () => {
    testIf('should prevent creating bullet with null content', async () => {
      const playbook = await playbookRepository.create('Test Playbook');

      await expect(
        db('bullets').insert({
          id: randomUUID(),
          playbook_id: playbook.id,
          content: null,
          bullet_metadata: JSON.stringify({
            helpful_count: 0,
            harmful_count: 0,
            neutral_count: 0,
          }),
          created_at: new Date(),
          modified_at: new Date(),
        })
      ).rejects.toThrow(/null value|not-null constraint/i);
    });

    testIf(
      'should prevent creating bullet with null bullet_metadata',
      async () => {
        const playbook = await playbookRepository.create('Test Playbook');

        await expect(
          db('bullets').insert({
            id: randomUUID(),
            playbook_id: playbook.id,
            content: 'Test content',
            bullet_metadata: null,
            created_at: new Date(),
            modified_at: new Date(),
          })
        ).rejects.toThrow(/null value|not-null constraint/i);
      }
    );
  });

  describe('Data Integrity', () => {
    testIf('should enforce UUID format for IDs', async () => {
      const playbook = await playbookRepository.create('Test Playbook');

      // Try to create bullet with invalid UUID
      await expect(
        db('bullets').insert({
          id: 'not-a-valid-uuid',
          playbook_id: playbook.id,
          content: 'Test',
          bullet_metadata: JSON.stringify({
            helpful_count: 0,
            harmful_count: 0,
            neutral_count: 0,
          }),
          created_at: new Date(),
          modified_at: new Date(),
        })
      ).rejects.toThrow();
    });

    testIf('should prevent duplicate IDs in bullets table', async () => {
      const playbook = await playbookRepository.create('Test Playbook');
      const bulletId = randomUUID();

      // Create first bullet
      await db('bullets').insert({
        id: bulletId,
        playbook_id: playbook.id,
        content: 'First bullet',
        bullet_metadata: JSON.stringify({
          helpful_count: 0,
          harmful_count: 0,
          neutral_count: 0,
        }),
        created_at: new Date(),
        modified_at: new Date(),
      });

      // Try to create second bullet with same ID
      await expect(
        db('bullets').insert({
          id: bulletId,
          playbook_id: playbook.id,
          content: 'Second bullet',
          bullet_metadata: JSON.stringify({
            helpful_count: 0,
            harmful_count: 0,
            neutral_count: 0,
          }),
          created_at: new Date(),
          modified_at: new Date(),
        })
      ).rejects.toThrow(/duplicate key|unique constraint/i);
    });
  });
});
