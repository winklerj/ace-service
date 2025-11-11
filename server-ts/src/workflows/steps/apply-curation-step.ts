/**
 * Apply Curation step function for LearnWorkflow
 * Executes operations on the playbook in a transactional manner
 */

import db from '../../database/client.js';
import { bulletRepository } from '../../services/repositories/BulletRepository.js';
import { Curation } from './curator-step.js';

export interface ApplyCurationResult {
  status: 'success' | 'failure';
  error?: string;
}

/**
 * Applies curation operations to a playbook using a database transaction
 * Handles ADD, UPDATE, TAG, and REMOVE operations atomically
 * @param playbookId The playbook ID to apply operations to
 * @param curation The curation containing operations to perform
 * @returns Result object with success/failure status and optional error
 */
export async function applyCuration(
  playbookId: string,
  curation: Curation
): Promise<ApplyCurationResult> {
  const trx = await db.transaction();

  try {
    for (const operation of curation.operations) {
      if (operation.type === 'ADD') {
        // Add new bullet with zero metadata counters
        await bulletRepository.create(playbookId, operation.content);
      } else if (operation.type === 'UPDATE') {
        // Update existing bullet content
        const bullet = await bulletRepository.findById(operation.bullet_id);
        if (!bullet) {
          throw new Error(`Bullet ${operation.bullet_id} not found`);
        }
        await bulletRepository.updateContent(
          operation.bullet_id,
          operation.content
        );
      } else if (operation.type === 'TAG') {
        // Tag a bullet (increment metadata counter)
        const bullet = await bulletRepository.findById(operation.bullet_id);
        if (!bullet) {
          throw new Error(`Bullet ${operation.bullet_id} not found`);
        }

        // Increment the appropriate counter
        await bulletRepository.incrementCounter(
          operation.bullet_id,
          operation.tag
        );
      } else if (operation.type === 'REMOVE') {
        // Remove bullet
        const bullet = await bulletRepository.findById(operation.bullet_id);
        if (!bullet) {
          throw new Error(`Bullet ${operation.bullet_id} not found`);
        }
        await bulletRepository.delete(operation.bullet_id);
      }
    }

    await trx.commit();
    return { status: 'success' };
  } catch (error) {
    await trx.rollback();
    return {
      status: 'failure',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
