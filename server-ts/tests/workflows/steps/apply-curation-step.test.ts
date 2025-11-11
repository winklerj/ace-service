import { describe, it, expect, beforeEach } from '@jest/globals';
import {
  applyCuration,
  ApplyCurationResult,
} from '../../../src/workflows/steps/apply-curation-step.js';
import { Curation } from '../../../src/workflows/steps/curator-step.js';
import { bulletRepository } from '../../../src/services/repositories/BulletRepository.js';
import { db, dbAvailable } from '../../setup.js';
import { randomUUID } from 'crypto';

describe('applyCuration', () => {
  // Skip all tests if database is not available
  const testIf = dbAvailable ? it : it.skip;

  const playbookId = randomUUID();

  beforeEach(async () => {
    if (!dbAvailable) return;

    // Create a playbook record for testing
    await db('playbooks').insert({
      id: playbookId,
      name: 'Test Playbook',
      user_id: randomUUID(),
      created_at: new Date(),
      modified_at: new Date(),
    });
  });

  testIf('should successfully add new bullets', async () => {
    const curation: Curation = {
      reasoning: 'Adding new bullets',
      operations: [
        { type: 'ADD', content: 'First new bullet' },
        { type: 'ADD', content: 'Second new bullet' },
      ],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');
    expect(result.error).toBeUndefined();

    // Verify bullets were added
    const bullets = await bulletRepository.findByPlaybookId(playbookId);
    expect(bullets).toHaveLength(2);
    expect(bullets[0].content).toBe('First new bullet');
    expect(bullets[1].content).toBe('Second new bullet');

    // Verify metadata is initialized to zeros
    expect(bullets[0].bullet_metadata).toEqual({
      helpful_count: 0,
      harmful_count: 0,
      neutral_count: 0,
    });
  });

  testIf('should successfully update existing bullets', async () => {
    // Create a bullet to update
    const bullet = await bulletRepository.create(
      playbookId,
      'Original content'
    );

    const curation: Curation = {
      reasoning: 'Updating existing bullet',
      operations: [
        {
          type: 'UPDATE',
          bullet_id: bullet.id,
          content: 'Updated content',
        },
      ],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');
    expect(result.error).toBeUndefined();

    // Verify bullet was updated
    const updated = await bulletRepository.findById(bullet.id);
    expect(updated?.content).toBe('Updated content');
  });

  testIf(
    'should successfully tag bullets (increment helpful counter)',
    async () => {
      const bullet = await bulletRepository.create(playbookId, 'Test bullet');

      const curation: Curation = {
        reasoning: 'Tagging bullet as helpful',
        operations: [{ type: 'TAG', bullet_id: bullet.id, tag: 'helpful' }],
      };

      const result = await applyCuration(playbookId, curation);

      expect(result.status).toBe('success');

      // Verify counter was incremented
      const tagged = await bulletRepository.findById(bullet.id);
      expect(tagged?.bullet_metadata.helpful_count).toBe(1);
      expect(tagged?.bullet_metadata.harmful_count).toBe(0);
      expect(tagged?.bullet_metadata.neutral_count).toBe(0);
    }
  );

  testIf(
    'should successfully tag bullets (increment harmful counter)',
    async () => {
      const bullet = await bulletRepository.create(playbookId, 'Test bullet');

      const curation: Curation = {
        reasoning: 'Tagging bullet as harmful',
        operations: [{ type: 'TAG', bullet_id: bullet.id, tag: 'harmful' }],
      };

      const result = await applyCuration(playbookId, curation);

      expect(result.status).toBe('success');

      // Verify counter was incremented
      const tagged = await bulletRepository.findById(bullet.id);
      expect(tagged?.bullet_metadata.helpful_count).toBe(0);
      expect(tagged?.bullet_metadata.harmful_count).toBe(1);
      expect(tagged?.bullet_metadata.neutral_count).toBe(0);
    }
  );

  testIf(
    'should successfully tag bullets (increment neutral counter)',
    async () => {
      const bullet = await bulletRepository.create(playbookId, 'Test bullet');

      const curation: Curation = {
        reasoning: 'Tagging bullet as neutral',
        operations: [{ type: 'TAG', bullet_id: bullet.id, tag: 'neutral' }],
      };

      const result = await applyCuration(playbookId, curation);

      expect(result.status).toBe('success');

      // Verify counter was incremented
      const tagged = await bulletRepository.findById(bullet.id);
      expect(tagged?.bullet_metadata.helpful_count).toBe(0);
      expect(tagged?.bullet_metadata.harmful_count).toBe(0);
      expect(tagged?.bullet_metadata.neutral_count).toBe(1);
    }
  );

  testIf('should successfully remove bullets', async () => {
    const bullet = await bulletRepository.create(
      playbookId,
      'Bullet to remove'
    );

    const curation: Curation = {
      reasoning: 'Removing bullet',
      operations: [{ type: 'REMOVE', bullet_id: bullet.id }],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');

    // Verify bullet was deleted
    const deleted = await bulletRepository.findById(bullet.id);
    expect(deleted).toBeNull();
  });

  testIf('should handle mixed operation types', async () => {
    const bullet1 = await bulletRepository.create(
      playbookId,
      'Bullet to update'
    );
    const bullet2 = await bulletRepository.create(playbookId, 'Bullet to tag');
    const bullet3 = await bulletRepository.create(
      playbookId,
      'Bullet to remove'
    );

    const curation: Curation = {
      reasoning: 'Mixed operations',
      operations: [
        { type: 'ADD', content: 'New bullet' },
        {
          type: 'UPDATE',
          bullet_id: bullet1.id,
          content: 'Updated bullet',
        },
        { type: 'TAG', bullet_id: bullet2.id, tag: 'helpful' },
        { type: 'REMOVE', bullet_id: bullet3.id },
      ],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');

    // Verify all operations were applied
    const bullets = await bulletRepository.findByPlaybookId(playbookId);
    expect(bullets).toHaveLength(3); // 1 added, 1 updated, 1 tagged, 1 removed

    const updated = await bulletRepository.findById(bullet1.id);
    expect(updated?.content).toBe('Updated bullet');

    const tagged = await bulletRepository.findById(bullet2.id);
    expect(tagged?.bullet_metadata.helpful_count).toBe(1);

    const removed = await bulletRepository.findById(bullet3.id);
    expect(removed).toBeNull();
  });

  testIf(
    'should rollback transaction on error (non-existent bullet)',
    async () => {
      // Create a bullet
      const bullet = await bulletRepository.create(
        playbookId,
        'Existing bullet'
      );

      const curation: Curation = {
        reasoning: 'Operations with error',
        operations: [
          { type: 'ADD', content: 'New bullet' },
          {
            type: 'UPDATE',
            bullet_id: 'non-existent-id',
            content: 'This should fail',
          },
        ],
      };

      const result = await applyCuration(playbookId, curation);

      expect(result.status).toBe('failure');
      expect(result.error).toContain('not found');

      // Verify transaction was rolled back - no new bullet should exist
      const bullets = await bulletRepository.findByPlaybookId(playbookId);
      expect(bullets).toHaveLength(1); // Only the original bullet
      expect(bullets[0].id).toBe(bullet.id);
    }
  );

  testIf(
    'should rollback transaction on TAG operation with non-existent bullet',
    async () => {
      const bullet = await bulletRepository.create(
        playbookId,
        'Existing bullet'
      );

      const curation: Curation = {
        reasoning: 'Tag non-existent bullet',
        operations: [
          { type: 'TAG', bullet_id: 'non-existent-id', tag: 'helpful' },
        ],
      };

      const result = await applyCuration(playbookId, curation);

      expect(result.status).toBe('failure');
      expect(result.error).toContain('not found');

      // Verify original bullet is unchanged
      const unchanged = await bulletRepository.findById(bullet.id);
      expect(unchanged?.bullet_metadata.helpful_count).toBe(0);
    }
  );

  testIf(
    'should rollback transaction on REMOVE operation with non-existent bullet',
    async () => {
      const bullet = await bulletRepository.create(
        playbookId,
        'Existing bullet'
      );

      const curation: Curation = {
        reasoning: 'Remove non-existent bullet',
        operations: [{ type: 'REMOVE', bullet_id: 'non-existent-id' }],
      };

      const result = await applyCuration(playbookId, curation);

      expect(result.status).toBe('failure');
      expect(result.error).toContain('not found');

      // Verify original bullet still exists
      const stillExists = await bulletRepository.findById(bullet.id);
      expect(stillExists).not.toBeNull();
    }
  );

  testIf('should rollback all operations if any operation fails', async () => {
    const bullet1 = await bulletRepository.create(playbookId, 'Bullet 1');
    const bullet2 = await bulletRepository.create(playbookId, 'Bullet 2');

    const curation: Curation = {
      reasoning: 'Multiple operations with one failure',
      operations: [
        { type: 'ADD', content: 'New bullet 1' },
        {
          type: 'UPDATE',
          bullet_id: bullet1.id,
          content: 'Updated bullet 1',
        },
        { type: 'TAG', bullet_id: bullet2.id, tag: 'helpful' },
        // This will fail
        {
          type: 'UPDATE',
          bullet_id: 'non-existent-id',
          content: 'This fails',
        },
        { type: 'ADD', content: 'New bullet 2' },
      ],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('failure');

    // Verify nothing was changed
    const bullets = await bulletRepository.findByPlaybookId(playbookId);
    expect(bullets).toHaveLength(2); // Original 2 bullets, no additions

    const unchanged1 = await bulletRepository.findById(bullet1.id);
    expect(unchanged1?.content).toBe('Bullet 1'); // Not updated

    const unchanged2 = await bulletRepository.findById(bullet2.id);
    expect(unchanged2?.bullet_metadata.helpful_count).toBe(0); // Not tagged
  });

  testIf('should handle empty operations array', async () => {
    const curation: Curation = {
      reasoning: 'No operations',
      operations: [],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');

    const bullets = await bulletRepository.findByPlaybookId(playbookId);
    expect(bullets).toHaveLength(0);
  });

  testIf('should handle multiple tags on same bullet', async () => {
    const bullet = await bulletRepository.create(playbookId, 'Test bullet');

    const curation: Curation = {
      reasoning: 'Multiple tags',
      operations: [
        { type: 'TAG', bullet_id: bullet.id, tag: 'helpful' },
        { type: 'TAG', bullet_id: bullet.id, tag: 'helpful' },
        { type: 'TAG', bullet_id: bullet.id, tag: 'harmful' },
      ],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');

    const tagged = await bulletRepository.findById(bullet.id);
    expect(tagged?.bullet_metadata.helpful_count).toBe(2);
    expect(tagged?.bullet_metadata.harmful_count).toBe(1);
  });

  testIf('should preserve metadata when updating bullet content', async () => {
    const bullet = await bulletRepository.create(playbookId, 'Original');

    // Tag it first
    await bulletRepository.incrementCounter(bullet.id, 'helpful');
    await bulletRepository.incrementCounter(bullet.id, 'harmful');

    const curation: Curation = {
      reasoning: 'Update content',
      operations: [
        {
          type: 'UPDATE',
          bullet_id: bullet.id,
          content: 'Updated content',
        },
      ],
    };

    const result = await applyCuration(playbookId, curation);

    expect(result.status).toBe('success');

    const updated = await bulletRepository.findById(bullet.id);
    expect(updated?.content).toBe('Updated content');
    expect(updated?.bullet_metadata.helpful_count).toBe(1);
    expect(updated?.bullet_metadata.harmful_count).toBe(1);
  });
});
