/**
 * Integration tests for LearnWorkflow
 * Tests the complete workflow end-to-end with database operations
 */

import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  jest,
} from '@jest/globals';
import { DBOS } from '@dbos-inc/dbos-sdk';
import { dbosConfig } from '../../src/config/dbos.config.js';
import { LearnWorkflow } from '../../src/workflows/LearnWorkflow.js';
import type {
  LearnWorkflowInput,
  LearnWorkflowOutput,
} from '../../src/workflows/utils/workflow-types.js';
import { playbookRepository } from '../../src/services/repositories/PlaybookRepository.js';
import { bulletRepository } from '../../src/services/repositories/BulletRepository.js';
import { learnJobRepository } from '../../src/services/repositories/LearnJobRepository.js';
import type { Reflection } from '../../src/workflows/steps/reflector-step.js';
import type { Curation } from '../../src/workflows/steps/curator-step.js';
import { dbAvailable } from '../setup.js';

// Mock the LLM steps
jest.mock('../../src/workflows/steps/reflector-step.js');
jest.mock('../../src/workflows/steps/curator-step.js');

import { callReflectorLLM } from '../../src/workflows/steps/reflector-step.js';
import { callCuratorLLM } from '../../src/workflows/steps/curator-step.js';

const mockCallReflectorLLM = callReflectorLLM as jest.MockedFunction<
  typeof callReflectorLLM
>;
const mockCallCuratorLLM = callCuratorLLM as jest.MockedFunction<
  typeof callCuratorLLM
>;

describe('LearnWorkflow Integration Tests', () => {
  let dbosInitialized = false;

  beforeAll(async () => {
    if (!dbAvailable) {
      console.log('Skipping LearnWorkflow tests - database not available');
      return;
    }

    try {
      // Initialize DBOS for workflow testing
      DBOS.setConfig(dbosConfig);
      await DBOS.launch();
      dbosInitialized = true;
      console.log('DBOS initialized for LearnWorkflow tests');
    } catch (error) {
      console.error('Failed to initialize DBOS:', error);
      dbosInitialized = false;
    }
  });

  afterAll(async () => {
    if (dbosInitialized) {
      await DBOS.shutdown();
      console.log('DBOS shutdown complete');
    }
  });

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('Successful workflow completion', () => {
    it('should complete workflow successfully with reflector and curator responses', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup: Create test playbook and bullets
      const playbook = await playbookRepository.create(
        'Test Playbook',
        'Test description'
      );
      const bullet1 = await bulletRepository.create(
        playbook.id,
        'Always check edge cases'
      );
      const bullet2 = await bulletRepository.create(
        playbook.id,
        'Validate input parameters'
      );

      // Create learn job
      const learnJob = await learnJobRepository.create(playbook.id);

      // Mock reflection response
      const mockReflection: Reflection = {
        reasoning: 'The agent failed to validate input',
        error_identification: 'Missing input validation',
        root_cause_analysis: 'No validation logic implemented',
        correct_approach: 'Add input validation before processing',
        key_insight: 'Always validate inputs to prevent errors',
        bullet_tags: [
          { id: bullet1.id, tag: 'helpful' },
          { id: bullet2.id, tag: 'neutral' },
        ],
      };

      // Mock curation response
      const mockCuration: Curation = {
        reasoning: 'Need to add validation bullet and tag helpful bullets',
        operations: [
          { type: 'ADD', content: 'Validate all inputs before processing' },
          { type: 'TAG', bullet_id: bullet1.id, tag: 'helpful' },
        ],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      // Prepare workflow input
      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Process the form submission',
        trajectory: `Retrieved Bullets:\n- ${bullet1.id}: ${bullet1.content}\n- ${bullet2.id}: ${bullet2.content}\n\nAgent Action: Processed without validation\nOutcome: Error due to invalid input`,
        ground_truth: 'Should validate input first',
        evaluation: 'Failed - no validation',
        reflector_additional_instructions: undefined,
        curator_additional_instructions: undefined,
      };

      // Execute workflow
      const result: LearnWorkflowOutput = await DBOS.startWorkflow(
        LearnWorkflow,
        {
          workflowID: `test-success-${Date.now()}`,
        }
      ).learnWorkflow(workflowInput);

      // Verify workflow result
      expect(result.status).toBe('completed');
      expect(result.learn_job_id).toBe(learnJob.id);
      expect(result.reflection).toEqual(mockReflection);
      expect(result.curation).toEqual(mockCuration);
      expect(result.error).toBeUndefined();

      // Verify database state - learn job updated
      const updatedJob = await learnJobRepository.findById(learnJob.id);
      expect(updatedJob).not.toBeNull();
      expect(updatedJob!.status).toBe('completed');
      expect(updatedJob!.error).toBeNull();
      expect(updatedJob!.reflection).toEqual(mockReflection);
      expect(updatedJob!.curation).toEqual(mockCuration);

      // Verify curation operations applied
      const bullets = await bulletRepository.findByPlaybookId(playbook.id);
      expect(bullets).toHaveLength(3); // 2 original + 1 added

      // Find the newly added bullet
      const newBullet = bullets.find(
        (b) => b.content === 'Validate all inputs before processing'
      );
      expect(newBullet).toBeDefined();

      // Verify TAG operation - helpful_count incremented
      const taggedBullet = await bulletRepository.findById(bullet1.id);
      expect(taggedBullet).not.toBeNull();
      expect(taggedBullet!.bullet_metadata.helpful_count).toBe(1);
    });
  });

  describe('Workflow failure handling', () => {
    it('should handle reflector LLM failure gracefully', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet = await bulletRepository.create(playbook.id, 'Test bullet');
      const learnJob = await learnJobRepository.create(playbook.id);

      // Mock reflector to throw error
      const mockError = new Error('Reflector LLM API failure');
      mockCallReflectorLLM.mockRejectedValue(mockError);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet.id}: ${bullet.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      // Execute workflow
      const result: LearnWorkflowOutput = await DBOS.startWorkflow(
        LearnWorkflow,
        {
          workflowID: `test-failure-${Date.now()}`,
        }
      ).learnWorkflow(workflowInput);

      // Verify workflow result shows failure
      expect(result.status).toBe('failed');
      expect(result.learn_job_id).toBe(learnJob.id);
      expect(result.error).toBe('Reflector LLM API failure');
      expect(result.reflection).toBeUndefined();
      expect(result.curation).toBeUndefined();

      // Verify database state - job marked as failed
      const updatedJob = await learnJobRepository.findById(learnJob.id);
      expect(updatedJob).not.toBeNull();
      expect(updatedJob!.status).toBe('failed');
      expect(updatedJob!.error).toBe('Reflector LLM API failure');
      expect(updatedJob!.reflection).toBeNull();
      expect(updatedJob!.curation).toBeNull();
    });

    it('should handle curator LLM failure gracefully', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet = await bulletRepository.create(playbook.id, 'Test bullet');
      const learnJob = await learnJobRepository.create(playbook.id);

      // Mock successful reflection
      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [{ id: bullet.id, tag: 'helpful' }],
      };
      mockCallReflectorLLM.mockResolvedValue(mockReflection);

      // Mock curator to throw error
      const mockError = new Error('Curator LLM API failure');
      mockCallCuratorLLM.mockRejectedValue(mockError);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet.id}: ${bullet.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      // Execute workflow
      const result: LearnWorkflowOutput = await DBOS.startWorkflow(
        LearnWorkflow,
        {
          workflowID: `test-curator-failure-${Date.now()}`,
        }
      ).learnWorkflow(workflowInput);

      // Verify workflow result shows failure
      expect(result.status).toBe('failed');
      expect(result.error).toBe('Curator LLM API failure');

      // Verify database state - reflection saved but job failed
      const updatedJob = await learnJobRepository.findById(learnJob.id);
      expect(updatedJob).not.toBeNull();
      expect(updatedJob!.status).toBe('failed');
      expect(updatedJob!.error).toBe('Curator LLM API failure');
      expect(updatedJob!.reflection).toEqual(mockReflection);
      expect(updatedJob!.curation).toBeNull();
    });
  });

  describe('Workflow idempotency', () => {
    it('should return same workflow instance when invoked with same workflow ID', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet = await bulletRepository.create(playbook.id, 'Test bullet');
      const learnJob = await learnJobRepository.create(playbook.id);

      // Mock responses
      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [{ id: bullet.id, tag: 'helpful' }],
      };

      const mockCuration: Curation = {
        reasoning: 'Test curation reasoning',
        operations: [{ type: 'TAG', bullet_id: bullet.id, tag: 'helpful' }],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet.id}: ${bullet.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      const workflowId = `test-idempotency-${Date.now()}`;

      // Execute workflow first time
      const result1: LearnWorkflowOutput = await DBOS.startWorkflow(
        LearnWorkflow,
        {
          workflowID: workflowId,
        }
      ).learnWorkflow(workflowInput);

      expect(result1.status).toBe('completed');

      // Execute workflow second time with same ID
      const result2: LearnWorkflowOutput = await DBOS.startWorkflow(
        LearnWorkflow,
        {
          workflowID: workflowId,
        }
      ).learnWorkflow(workflowInput);

      // Results should be identical
      expect(result2.status).toBe(result1.status);
      expect(result2.learn_job_id).toBe(result1.learn_job_id);
      expect(result2.reflection).toEqual(result1.reflection);
      expect(result2.curation).toEqual(result1.curation);

      // Verify LLM was only called once (due to idempotency)
      expect(mockCallReflectorLLM).toHaveBeenCalledTimes(1);
      expect(mockCallCuratorLLM).toHaveBeenCalledTimes(1);

      // Verify TAG operation only applied once
      const taggedBullet = await bulletRepository.findById(bullet.id);
      expect(taggedBullet!.bullet_metadata.helpful_count).toBe(1); // Not 2
    });
  });

  describe('Curation operations', () => {
    it('should handle ADD operation correctly', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet = await bulletRepository.create(
        playbook.id,
        'Existing bullet'
      );
      const learnJob = await learnJobRepository.create(playbook.id);

      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [{ id: bullet.id, tag: 'neutral' }],
      };

      const mockCuration: Curation = {
        reasoning: 'Adding new bullet',
        operations: [{ type: 'ADD', content: 'New bullet content' }],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet.id}: ${bullet.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      await DBOS.startWorkflow(LearnWorkflow, {
        workflowID: `test-add-${Date.now()}`,
      }).learnWorkflow(workflowInput);

      // Verify new bullet was added
      const bullets = await bulletRepository.findByPlaybookId(playbook.id);
      expect(bullets).toHaveLength(2);

      const newBullet = bullets.find((b) => b.content === 'New bullet content');
      expect(newBullet).toBeDefined();
      expect(newBullet!.playbook_id).toBe(playbook.id);
    });

    it('should handle UPDATE operation correctly', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet = await bulletRepository.create(
        playbook.id,
        'Original content'
      );
      const learnJob = await learnJobRepository.create(playbook.id);

      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [{ id: bullet.id, tag: 'neutral' }],
      };

      const mockCuration: Curation = {
        reasoning: 'Updating bullet content',
        operations: [
          { type: 'UPDATE', bullet_id: bullet.id, content: 'Updated content' },
        ],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet.id}: ${bullet.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      await DBOS.startWorkflow(LearnWorkflow, {
        workflowID: `test-update-${Date.now()}`,
      }).learnWorkflow(workflowInput);

      // Verify bullet was updated
      const updatedBullet = await bulletRepository.findById(bullet.id);
      expect(updatedBullet).not.toBeNull();
      expect(updatedBullet!.content).toBe('Updated content');
    });

    it('should handle TAG operation correctly', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet = await bulletRepository.create(playbook.id, 'Test bullet');
      const learnJob = await learnJobRepository.create(playbook.id);

      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [{ id: bullet.id, tag: 'helpful' }],
      };

      const mockCuration: Curation = {
        reasoning: 'Tagging bullets',
        operations: [
          { type: 'TAG', bullet_id: bullet.id, tag: 'helpful' },
          { type: 'TAG', bullet_id: bullet.id, tag: 'harmful' },
        ],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet.id}: ${bullet.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      await DBOS.startWorkflow(LearnWorkflow, {
        workflowID: `test-tag-${Date.now()}`,
      }).learnWorkflow(workflowInput);

      // Verify tags were incremented
      const taggedBullet = await bulletRepository.findById(bullet.id);
      expect(taggedBullet).not.toBeNull();
      expect(taggedBullet!.bullet_metadata.helpful_count).toBe(1);
      expect(taggedBullet!.bullet_metadata.harmful_count).toBe(1);
      expect(taggedBullet!.bullet_metadata.neutral_count).toBe(0);
    });

    it('should handle REMOVE operation correctly', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet1 = await bulletRepository.create(
        playbook.id,
        'Keep this bullet'
      );
      const bullet2 = await bulletRepository.create(
        playbook.id,
        'Remove this bullet'
      );
      const learnJob = await learnJobRepository.create(playbook.id);

      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [
          { id: bullet1.id, tag: 'helpful' },
          { id: bullet2.id, tag: 'harmful' },
        ],
      };

      const mockCuration: Curation = {
        reasoning: 'Removing harmful bullet',
        operations: [{ type: 'REMOVE', bullet_id: bullet2.id }],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet1.id}: ${bullet1.content}\n- ${bullet2.id}: ${bullet2.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      await DBOS.startWorkflow(LearnWorkflow, {
        workflowID: `test-remove-${Date.now()}`,
      }).learnWorkflow(workflowInput);

      // Verify bullet was removed
      const bullets = await bulletRepository.findByPlaybookId(playbook.id);
      expect(bullets).toHaveLength(1);
      expect(bullets[0].id).toBe(bullet1.id);

      const deletedBullet = await bulletRepository.findById(bullet2.id);
      expect(deletedBullet).toBeNull();
    });

    it('should handle multiple mixed operations correctly', async () => {
      if (!dbAvailable || !dbosInitialized) {
        console.log('Skipping test - database or DBOS not available');
        return;
      }

      // Setup
      const playbook = await playbookRepository.create('Test Playbook');
      const bullet1 = await bulletRepository.create(
        playbook.id,
        'Bullet to update'
      );
      const bullet2 = await bulletRepository.create(
        playbook.id,
        'Bullet to tag'
      );
      const bullet3 = await bulletRepository.create(
        playbook.id,
        'Bullet to remove'
      );
      const learnJob = await learnJobRepository.create(playbook.id);

      const mockReflection: Reflection = {
        reasoning: 'Test reasoning',
        error_identification: 'Test error',
        root_cause_analysis: 'Test root cause',
        correct_approach: 'Test approach',
        key_insight: 'Test insight',
        bullet_tags: [
          { id: bullet1.id, tag: 'helpful' },
          { id: bullet2.id, tag: 'helpful' },
          { id: bullet3.id, tag: 'harmful' },
        ],
      };

      const mockCuration: Curation = {
        reasoning: 'Multiple operations needed',
        operations: [
          { type: 'ADD', content: 'Newly added bullet' },
          {
            type: 'UPDATE',
            bullet_id: bullet1.id,
            content: 'Updated bullet content',
          },
          { type: 'TAG', bullet_id: bullet2.id, tag: 'helpful' },
          { type: 'REMOVE', bullet_id: bullet3.id },
        ],
      };

      mockCallReflectorLLM.mockResolvedValue(mockReflection);
      mockCallCuratorLLM.mockResolvedValue(mockCuration);

      const workflowInput: LearnWorkflowInput = {
        playbook_id: playbook.id,
        learn_job_id: learnJob.id,
        user_message: 'Test message',
        trajectory: `Retrieved Bullets:\n- ${bullet1.id}: ${bullet1.content}\n- ${bullet2.id}: ${bullet2.content}\n- ${bullet3.id}: ${bullet3.content}\n\nAgent Action: Test\nOutcome: Success`,
      };

      await DBOS.startWorkflow(LearnWorkflow, {
        workflowID: `test-mixed-ops-${Date.now()}`,
      }).learnWorkflow(workflowInput);

      // Verify all operations were applied
      const bullets = await bulletRepository.findByPlaybookId(playbook.id);
      expect(bullets).toHaveLength(3); // 3 original - 1 removed + 1 added = 3

      // Verify ADD
      const addedBullet = bullets.find(
        (b) => b.content === 'Newly added bullet'
      );
      expect(addedBullet).toBeDefined();

      // Verify UPDATE
      const updatedBullet = await bulletRepository.findById(bullet1.id);
      expect(updatedBullet!.content).toBe('Updated bullet content');

      // Verify TAG
      const taggedBullet = await bulletRepository.findById(bullet2.id);
      expect(taggedBullet!.bullet_metadata.helpful_count).toBe(1);

      // Verify REMOVE
      const removedBullet = await bulletRepository.findById(bullet3.id);
      expect(removedBullet).toBeNull();
    });
  });
});
