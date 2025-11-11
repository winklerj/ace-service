import { describe, it, expect, beforeEach } from '@jest/globals';
import { updateLearnJobStatus } from '../../../src/workflows/steps/learn-job-step.js';
import {
  learnJobRepository,
  LearnJobStatus,
  Reflection,
  Curation,
} from '../../../src/services/repositories/LearnJobRepository.js';
import { db, dbAvailable } from '../../setup.js';
import { randomUUID } from 'crypto';

describe('updateLearnJobStatus', () => {
  // Skip all tests if database is not available
  const testIf = dbAvailable ? it : it.skip;

  const playbookId = randomUUID();
  let jobId: string;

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

    // Create a learn job
    const job = await learnJobRepository.create(playbookId);
    jobId = job.id;
  });

  testIf('should update status to running', async () => {
    await updateLearnJobStatus(jobId, 'running');

    const job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('running');
    expect(job?.error).toBeNull();
    expect(job?.reflection).toBeNull();
    expect(job?.curation).toBeNull();
  });

  testIf('should update status to completed', async () => {
    await updateLearnJobStatus(jobId, 'completed');

    const job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('completed');
  });

  testIf('should update status to failed with error message', async () => {
    const errorMessage = 'OpenAI API rate limit exceeded';

    await updateLearnJobStatus(jobId, 'failed', errorMessage);

    const job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('failed');
    expect(job?.error).toBe(errorMessage);
  });

  testIf(
    'should store reflection data with proper JSON serialization',
    async () => {
      const reflection: Reflection = {
        reasoning: 'The model made a calculation error',
        error_identification: 'Incorrectly computed 2+2=5',
        root_cause_analysis: 'Basic arithmetic mistake',
        correct_approach: 'Should verify basic calculations',
        key_insight: 'Always double-check arithmetic',
        bullet_tags: [
          { id: 'bullet-123', tag: 'helpful' },
          { id: 'bullet-456', tag: 'harmful' },
        ],
      };

      await updateLearnJobStatus(jobId, 'running', undefined, reflection);

      const job = await learnJobRepository.findById(jobId);
      expect(job?.status).toBe('running');
      expect(job?.reflection).toEqual(reflection);
    }
  );

  testIf(
    'should store curation data with proper JSON serialization',
    async () => {
      const curation: Curation = {
        reasoning: 'Need to update playbook',
        operations: [
          { type: 'ADD', content: 'New bullet content' },
          {
            type: 'UPDATE',
            bullet_id: 'bullet-123',
            content: 'Updated content',
          },
          { type: 'TAG', bullet_id: 'bullet-456', tag: 'helpful' },
          { type: 'REMOVE', bullet_id: 'bullet-789' },
        ],
      };

      await updateLearnJobStatus(
        jobId,
        'running',
        undefined,
        undefined,
        curation
      );

      const job = await learnJobRepository.findById(jobId);
      expect(job?.status).toBe('running');
      expect(job?.curation).toEqual(curation);
    }
  );

  testIf('should store both reflection and curation', async () => {
    const reflection: Reflection = {
      reasoning: 'Analysis',
      error_identification: 'Error found',
      root_cause_analysis: 'Root cause',
      correct_approach: 'Correct way',
      key_insight: 'Key learning',
      bullet_tags: [],
    };

    const curation: Curation = {
      reasoning: 'Curation reasoning',
      operations: [{ type: 'ADD', content: 'New bullet' }],
    };

    await updateLearnJobStatus(
      jobId,
      'completed',
      undefined,
      reflection,
      curation
    );

    const job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('completed');
    expect(job?.reflection).toEqual(reflection);
    expect(job?.curation).toEqual(curation);
  });

  testIf('should handle complex nested reflection data', async () => {
    const reflection: Reflection = {
      reasoning: 'Complex analysis with "quotes" and {special: "chars"}',
      error_identification: 'Error with\nnewlines',
      root_cause_analysis: "Root cause with 'single quotes'",
      correct_approach: 'Approach with $special characters',
      key_insight: 'Insight with unicode: 你好',
      bullet_tags: [
        { id: 'a1b2c3d4-e5f6-4789-0123-456789abcdef', tag: 'helpful' },
        { id: 'f9e8d7c6-b5a4-3210-9876-543210fedcba', tag: 'harmful' },
        { id: '11111111-2222-3333-4444-555555555555', tag: 'neutral' },
      ],
    };

    await updateLearnJobStatus(jobId, 'completed', undefined, reflection);

    const job = await learnJobRepository.findById(jobId);
    expect(job?.reflection).toEqual(reflection);
  });

  testIf('should handle complex nested curation data', async () => {
    const curation: Curation = {
      reasoning: 'Complex reasoning with special chars: "test" & <html>',
      operations: [
        { type: 'ADD', content: 'Content with\nmultiple\nlines' },
        {
          type: 'UPDATE',
          bullet_id: 'a1b2c3d4-e5f6-4789-0123-456789abcdef',
          content: 'Updated with {json: "like"} content',
        },
        {
          type: 'TAG',
          bullet_id: 'f9e8d7c6-b5a4-3210-9876-543210fedcba',
          tag: 'harmful',
        },
        {
          type: 'REMOVE',
          bullet_id: '11111111-2222-3333-4444-555555555555',
        },
      ],
    };

    await updateLearnJobStatus(
      jobId,
      'completed',
      undefined,
      undefined,
      curation
    );

    const job = await learnJobRepository.findById(jobId);
    expect(job?.curation).toEqual(curation);
  });

  testIf('should update status multiple times', async () => {
    // Start as pending
    let job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('pending');

    // Update to running
    await updateLearnJobStatus(jobId, 'running');
    job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('running');

    // Add reflection
    const reflection: Reflection = {
      reasoning: 'Test',
      error_identification: 'Test',
      root_cause_analysis: 'Test',
      correct_approach: 'Test',
      key_insight: 'Test',
      bullet_tags: [],
    };
    await updateLearnJobStatus(jobId, 'running', undefined, reflection);
    job = await learnJobRepository.findById(jobId);
    expect(job?.reflection).toEqual(reflection);

    // Add curation
    const curation: Curation = {
      reasoning: 'Test',
      operations: [],
    };
    await updateLearnJobStatus(
      jobId,
      'running',
      undefined,
      undefined,
      curation
    );
    job = await learnJobRepository.findById(jobId);
    expect(job?.curation).toEqual(curation);
    expect(job?.reflection).toEqual(reflection); // Should still have reflection

    // Complete
    await updateLearnJobStatus(jobId, 'completed');
    job = await learnJobRepository.findById(jobId);
    expect(job?.status).toBe('completed');
    expect(job?.reflection).toEqual(reflection); // Should still have reflection
    expect(job?.curation).toEqual(curation); // Should still have curation
  });

  testIf('should throw error when updating non-existent job', async () => {
    const nonExistentId = randomUUID();

    await expect(
      updateLearnJobStatus(nonExistentId, 'running')
    ).rejects.toThrow(`Learn job with id ${nonExistentId} not found`);
  });

  testIf('should handle empty bullet_tags array in reflection', async () => {
    const reflection: Reflection = {
      reasoning: 'No bullets to tag',
      error_identification: 'N/A',
      root_cause_analysis: 'N/A',
      correct_approach: 'N/A',
      key_insight: 'N/A',
      bullet_tags: [],
    };

    await updateLearnJobStatus(jobId, 'completed', undefined, reflection);

    const job = await learnJobRepository.findById(jobId);
    expect(job?.reflection?.bullet_tags).toEqual([]);
  });

  testIf('should handle empty operations array in curation', async () => {
    const curation: Curation = {
      reasoning: 'No operations needed',
      operations: [],
    };

    await updateLearnJobStatus(
      jobId,
      'completed',
      undefined,
      undefined,
      curation
    );

    const job = await learnJobRepository.findById(jobId);
    expect(job?.curation?.operations).toEqual([]);
  });

  testIf('should handle all three tag types in reflection', async () => {
    const reflection: Reflection = {
      reasoning: 'Test all tags',
      error_identification: 'Test',
      root_cause_analysis: 'Test',
      correct_approach: 'Test',
      key_insight: 'Test',
      bullet_tags: [
        { id: randomUUID(), tag: 'helpful' },
        { id: randomUUID(), tag: 'harmful' },
        { id: randomUUID(), tag: 'neutral' },
      ],
    };

    await updateLearnJobStatus(jobId, 'completed', undefined, reflection);

    const job = await learnJobRepository.findById(jobId);
    expect(job?.reflection?.bullet_tags).toHaveLength(3);
    expect(job?.reflection?.bullet_tags[0].tag).toBe('helpful');
    expect(job?.reflection?.bullet_tags[1].tag).toBe('harmful');
    expect(job?.reflection?.bullet_tags[2].tag).toBe('neutral');
  });

  testIf('should handle all four operation types in curation', async () => {
    const curation: Curation = {
      reasoning: 'Test all operations',
      operations: [
        { type: 'ADD', content: 'Add content' },
        {
          type: 'UPDATE',
          bullet_id: randomUUID(),
          content: 'Update content',
        },
        { type: 'TAG', bullet_id: randomUUID(), tag: 'helpful' },
        { type: 'REMOVE', bullet_id: randomUUID() },
      ],
    };

    await updateLearnJobStatus(
      jobId,
      'completed',
      undefined,
      undefined,
      curation
    );

    const job = await learnJobRepository.findById(jobId);
    expect(job?.curation?.operations).toHaveLength(4);
    expect(job?.curation?.operations[0].type).toBe('ADD');
    expect(job?.curation?.operations[1].type).toBe('UPDATE');
    expect(job?.curation?.operations[2].type).toBe('TAG');
    expect(job?.curation?.operations[3].type).toBe('REMOVE');
  });

  testIf(
    'should preserve existing data when updating only status',
    async () => {
      // First, set reflection and curation
      const reflection: Reflection = {
        reasoning: 'Initial',
        error_identification: 'Initial',
        root_cause_analysis: 'Initial',
        correct_approach: 'Initial',
        key_insight: 'Initial',
        bullet_tags: [],
      };

      const curation: Curation = {
        reasoning: 'Initial',
        operations: [],
      };

      await updateLearnJobStatus(
        jobId,
        'running',
        undefined,
        reflection,
        curation
      );

      // Now update only status
      await updateLearnJobStatus(jobId, 'completed');

      const job = await learnJobRepository.findById(jobId);
      expect(job?.status).toBe('completed');
      expect(job?.reflection).toEqual(reflection);
      expect(job?.curation).toEqual(curation);
    }
  );
});
