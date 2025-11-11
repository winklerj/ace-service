/**
 * DBOS Workflow for the ACE Learning Process
 * Orchestrates: Extract Playbook -> Reflect -> Curate -> Apply
 */

import { DBOS } from '@dbos-inc/dbos-sdk';
import type {
  LearnWorkflowInput,
  LearnWorkflowOutput,
} from './utils/workflow-types.js';
import { extractPlaybookFromTrajectory } from './utils/trajectory-parser.js';
import { retrieveGlobalPlaybook } from './steps/playbook-step.js';
import { callReflectorLLM } from './steps/reflector-step.js';
import type { Reflection } from './steps/reflector-step.js';
import { callCuratorLLM } from './steps/curator-step.js';
import type { Curation } from './steps/curator-step.js';
import { learnJobRepository } from '../services/repositories/LearnJobRepository.js';
import { bulletRepository } from '../services/repositories/BulletRepository.js';

/**
 * LearnWorkflow class implementing the ACE learning process
 */
export class LearnWorkflow {
  /**
   * Main workflow function that orchestrates the learning process
   */
  @DBOS.workflow()
  static async learnWorkflow(
    input: LearnWorkflowInput
  ): Promise<LearnWorkflowOutput> {
    const { playbook_id, learn_job_id, trajectory } = input;

    try {
      // Step 1: Update job status to running
      await LearnWorkflow.updateJobStatus(learn_job_id, 'running');

      // Step 2: Extract retrieved playbook from trajectory
      const retrieved_playbook =
        await LearnWorkflow.extractPlaybook(trajectory);

      // Step 3: Retrieve global playbook (all bullets)
      const global_playbook = await LearnWorkflow.retrievePlaybook(playbook_id);

      // Step 4: Call Reflector LLM to analyze the run
      const reflection = await LearnWorkflow.reflect({
        retrieved_playbook,
        trajectory: input.trajectory,
        ground_truth: input.ground_truth,
        evaluation: input.evaluation,
        reflector_additional_instructions:
          input.reflector_additional_instructions,
      });

      // Step 5: Update job with reflection
      await LearnWorkflow.updateJobWithReflection(learn_job_id, reflection);

      // Step 6: Call Curator LLM to determine playbook changes
      const curation = await LearnWorkflow.curate({
        user_message: input.user_message,
        global_playbook,
        trajectory: input.trajectory,
        reflection,
        curator_additional_instructions: input.curator_additional_instructions,
      });

      // Step 7: Update job with curation
      await LearnWorkflow.updateJobWithCuration(learn_job_id, curation);

      // Step 8: Apply curation operations to playbook
      await LearnWorkflow.applyCuration(playbook_id, curation);

      // Step 9: Mark job as completed
      await LearnWorkflow.updateJobStatus(learn_job_id, 'completed');

      return {
        learn_job_id,
        status: 'completed',
        reflection,
        curation,
      };
    } catch (error) {
      // On error, update job status to failed
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await LearnWorkflow.updateJobStatusWithError(learn_job_id, errorMessage);

      return {
        learn_job_id,
        status: 'failed',
        error: errorMessage,
      };
    }
  }

  /**
   * Step: Update job status
   */
  @DBOS.step()
  static async updateJobStatus(
    learn_job_id: string,
    status: 'pending' | 'running' | 'completed' | 'failed'
  ): Promise<void> {
    await learnJobRepository.updateStatus(learn_job_id, status);
  }

  /**
   * Step: Update job status with error
   */
  @DBOS.step()
  static async updateJobStatusWithError(
    learn_job_id: string,
    error: string
  ): Promise<void> {
    await learnJobRepository.updateStatus(learn_job_id, 'failed', error);
  }

  /**
   * Step: Extract retrieved playbook from trajectory
   */
  @DBOS.step()
  static async extractPlaybook(trajectory: string): Promise<string> {
    return extractPlaybookFromTrajectory(trajectory);
  }

  /**
   * Step: Retrieve global playbook (all bullets)
   */
  @DBOS.step()
  static async retrievePlaybook(playbook_id: string): Promise<string> {
    return retrieveGlobalPlaybook(playbook_id);
  }

  /**
   * Step: Call Reflector LLM
   */
  @DBOS.step()
  static async reflect(input: {
    retrieved_playbook: string;
    trajectory: string;
    ground_truth?: string;
    evaluation?: string;
    reflector_additional_instructions?: string;
  }): Promise<Reflection> {
    return callReflectorLLM(input);
  }

  /**
   * Step: Update job with reflection
   */
  @DBOS.step()
  static async updateJobWithReflection(
    learn_job_id: string,
    reflection: Reflection
  ): Promise<void> {
    await learnJobRepository.updateStatus(
      learn_job_id,
      'running',
      undefined,
      reflection
    );
  }

  /**
   * Step: Call Curator LLM
   */
  @DBOS.step()
  static async curate(input: {
    user_message: string;
    global_playbook: string;
    trajectory: string;
    reflection: Reflection;
    curator_additional_instructions?: string;
  }): Promise<Curation> {
    return callCuratorLLM(input);
  }

  /**
   * Step: Update job with curation
   */
  @DBOS.step()
  static async updateJobWithCuration(
    learn_job_id: string,
    curation: Curation
  ): Promise<void> {
    await learnJobRepository.updateStatus(
      learn_job_id,
      'running',
      undefined,
      undefined,
      curation
    );
  }

  /**
   * Step: Apply curation operations to the playbook
   */
  @DBOS.step()
  static async applyCuration(
    playbook_id: string,
    curation: Curation
  ): Promise<void> {
    for (const operation of curation.operations) {
      switch (operation.type) {
        case 'ADD':
          await bulletRepository.create(playbook_id, operation.content);
          break;
        case 'UPDATE':
          await bulletRepository.updateContent(
            operation.bullet_id,
            operation.content
          );
          break;
        case 'TAG':
          await bulletRepository.incrementCounter(
            operation.bullet_id,
            operation.tag
          );
          break;
        case 'REMOVE':
          await bulletRepository.delete(operation.bullet_id);
          break;
      }
    }
  }
}
