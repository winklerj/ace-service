/**
 * Curator step function for LearnWorkflow
 * Determines what changes to make to the playbook
 */

import { renderCuratorPrompt, Reflection } from '../../prompts/curator.js';
import { callOpenAIWithSchema } from '../../services/openai-client.js';
import { CurationSchema } from '../../schemas/llm.js';
import { z } from 'zod';

export interface CuratorInput {
  user_message: string;
  global_playbook: string;
  trajectory: string;
  reflection: Reflection;
  curator_additional_instructions?: string;
}

export type Curation = z.infer<typeof CurationSchema>;

/**
 * Calls the Curator LLM to determine what changes to make to the playbook
 * @param input The curator input containing reflection, playbook, and trajectory
 * @returns The curation output from the LLM containing operations to perform
 * @throws Error if the LLM refuses to respond or if validation fails
 */
export async function callCuratorLLM(input: CuratorInput): Promise<Curation> {
  // Render the prompt using the template
  const prompt = renderCuratorPrompt({
    user_message: input.user_message,
    global_playbook: input.global_playbook,
    trajectory: input.trajectory,
    reflection: input.reflection,
    curator_additional_instructions: input.curator_additional_instructions,
  });

  // Call OpenAI with structured output
  const curation = await callOpenAIWithSchema(
    prompt,
    CurationSchema,
    'Curation',
    0.7
  );

  // Validate that all operation bullet IDs (for UPDATE, TAG, REMOVE) exist in global_playbook
  const invalidBulletIds: string[] = [];

  for (const operation of curation.operations) {
    if (
      operation.type === 'UPDATE' ||
      operation.type === 'TAG' ||
      operation.type === 'REMOVE'
    ) {
      if (!input.global_playbook.includes(operation.bullet_id)) {
        invalidBulletIds.push(`${operation.type}: ${operation.bullet_id}`);
      }
    }
  }

  if (invalidBulletIds.length > 0) {
    throw new Error(
      `The following bullet IDs in operations do not exist in global_playbook: ${invalidBulletIds.join(', ')}.`
    );
  }

  return curation;
}
