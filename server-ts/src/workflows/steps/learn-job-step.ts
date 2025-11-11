/**
 * Learn Job step function for LearnWorkflow
 * Updates learn job status and data in the database
 */

import {
  learnJobRepository,
  LearnJobStatus,
  Reflection,
  Curation,
} from '../../services/repositories/LearnJobRepository.js';

/**
 * Updates a learn job's status and optional fields (error, reflection, curation)
 * Properly serializes JSON fields for database storage
 * @param jobId The learn job ID to update
 * @param status The new status for the job
 * @param error Optional error message (for failed status)
 * @param reflection Optional reflection data from reflector step
 * @param curation Optional curation data from curator step
 * @throws Error if the learn job is not found
 */
export async function updateLearnJobStatus(
  jobId: string,
  status: LearnJobStatus,
  error?: string,
  reflection?: Reflection,
  curation?: Curation
): Promise<void> {
  await learnJobRepository.updateStatus(
    jobId,
    status,
    error,
    reflection,
    curation
  );
}
