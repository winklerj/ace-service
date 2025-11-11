import { describe, it, expect, beforeEach } from '@jest/globals';
import { retrieveGlobalPlaybook } from '../../../src/workflows/steps/playbook-step.js';
import { bulletRepository } from '../../../src/services/repositories/BulletRepository.js';
import { db, dbAvailable } from '../../setup.js';
import { randomUUID } from 'crypto';

describe('retrieveGlobalPlaybook', () => {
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

  testIf('should return formatted playbook with multiple bullets', async () => {
    // Create test bullets
    const bullet1 = await bulletRepository.create(
      playbookId,
      'Always validate user input'
    );
    const bullet2 = await bulletRepository.create(
      playbookId,
      'Handle errors gracefully'
    );
    const bullet3 = await bulletRepository.create(
      playbookId,
      'Log important events'
    );

    // Increment some counters to have interesting metadata
    await bulletRepository.incrementCounter(bullet1.id, 'helpful');
    await bulletRepository.incrementCounter(bullet1.id, 'helpful');
    await bulletRepository.incrementCounter(bullet1.id, 'helpful');

    await bulletRepository.incrementCounter(bullet2.id, 'helpful');
    await bulletRepository.incrementCounter(bullet2.id, 'harmful');

    await bulletRepository.incrementCounter(bullet3.id, 'neutral');

    const result = await retrieveGlobalPlaybook(playbookId);

    // Verify format: "[id] helpful=X harmful=Y :: content"
    expect(result).toContain(`[${bullet1.id}] helpful=3 harmful=0`);
    expect(result).toContain('Always validate user input');

    expect(result).toContain(`[${bullet2.id}] helpful=1 harmful=1`);
    expect(result).toContain('Handle errors gracefully');

    expect(result).toContain(`[${bullet3.id}] helpful=0 harmful=0`);
    expect(result).toContain('Log important events');

    // Verify bullets are separated by newlines
    const lines = result.split('\n');
    expect(lines).toHaveLength(3);
  });

  testIf(
    'should return "(No bullets in playbook)" for empty playbook',
    async () => {
      const result = await retrieveGlobalPlaybook(playbookId);

      expect(result).toBe('(No bullets in playbook)');
    }
  );

  testIf('should format bullets with zero counters correctly', async () => {
    const bullet = await bulletRepository.create(
      playbookId,
      'New bullet with no tags'
    );

    const result = await retrieveGlobalPlaybook(playbookId);

    expect(result).toBe(
      `[${bullet.id}] helpful=0 harmful=0 :: New bullet with no tags`
    );
  });

  testIf('should order bullets by creation date (oldest first)', async () => {
    // Create bullets with slight delays to ensure different timestamps
    const bullet1 = await bulletRepository.create(playbookId, 'First bullet');

    // Small delay
    await new Promise((resolve) => setTimeout(resolve, 10));

    const bullet2 = await bulletRepository.create(playbookId, 'Second bullet');

    await new Promise((resolve) => setTimeout(resolve, 10));

    const bullet3 = await bulletRepository.create(playbookId, 'Third bullet');

    const result = await retrieveGlobalPlaybook(playbookId);
    const lines = result.split('\n');

    // Verify order
    expect(lines[0]).toContain(bullet1.id);
    expect(lines[0]).toContain('First bullet');

    expect(lines[1]).toContain(bullet2.id);
    expect(lines[1]).toContain('Second bullet');

    expect(lines[2]).toContain(bullet3.id);
    expect(lines[2]).toContain('Third bullet');
  });

  testIf('should handle bullets with special characters', async () => {
    const bullet = await bulletRepository.create(
      playbookId,
      'Use "quotes" and {braces} and $symbols carefully'
    );

    const result = await retrieveGlobalPlaybook(playbookId);

    expect(result).toContain(
      'Use "quotes" and {braces} and $symbols carefully'
    );
    expect(result).toContain(bullet.id);
  });

  testIf('should handle bullets with newlines in content', async () => {
    const bullet = await bulletRepository.create(
      playbookId,
      'Multi-line\nbullet\ncontent'
    );

    const result = await retrieveGlobalPlaybook(playbookId);

    expect(result).toContain('Multi-line\nbullet\ncontent');
    expect(result).toContain(bullet.id);
  });

  testIf('should handle large numbers in metadata counters', async () => {
    const bullet = await bulletRepository.create(
      playbookId,
      'Highly tagged bullet'
    );

    // Increment counters many times
    for (let i = 0; i < 100; i++) {
      await bulletRepository.incrementCounter(bullet.id, 'helpful');
    }
    for (let i = 0; i < 50; i++) {
      await bulletRepository.incrementCounter(bullet.id, 'harmful');
    }

    const result = await retrieveGlobalPlaybook(playbookId);

    expect(result).toContain(`[${bullet.id}] helpful=100 harmful=50`);
  });

  testIf(
    'should only retrieve bullets for the specified playbook',
    async () => {
      // Create bullets in our playbook
      const bullet1 = await bulletRepository.create(
        playbookId,
        'Bullet in target playbook'
      );

      // Create another playbook and bullet
      const otherPlaybookId = randomUUID();
      await db('playbooks').insert({
        id: otherPlaybookId,
        name: 'Other Playbook',
        user_id: randomUUID(),
        created_at: new Date(),
        modified_at: new Date(),
      });

      await bulletRepository.create(
        otherPlaybookId,
        'Bullet in other playbook'
      );

      const result = await retrieveGlobalPlaybook(playbookId);

      // Should only contain the target playbook's bullet
      expect(result).toContain('Bullet in target playbook');
      expect(result).not.toContain('Bullet in other playbook');
      expect(result.split('\n')).toHaveLength(1);
    }
  );

  testIf('should handle non-existent playbook', async () => {
    const nonExistentId = randomUUID();
    const result = await retrieveGlobalPlaybook(nonExistentId);

    expect(result).toBe('(No bullets in playbook)');
  });

  testIf(
    'should include neutral_count in metadata but not display it',
    async () => {
      const bullet = await bulletRepository.create(
        playbookId,
        'Test neutral counter'
      );

      await bulletRepository.incrementCounter(bullet.id, 'neutral');
      await bulletRepository.incrementCounter(bullet.id, 'neutral');

      const result = await retrieveGlobalPlaybook(playbookId);

      // Format only shows helpful and harmful, not neutral
      expect(result).toContain(`[${bullet.id}] helpful=0 harmful=0`);
      expect(result).toContain('Test neutral counter');

      // Verify the bullet actually has neutral_count=2
      const retrievedBullet = await bulletRepository.findById(bullet.id);
      expect(retrievedBullet?.bullet_metadata.neutral_count).toBe(2);
    }
  );
});
