/**
 * Reflector step function for LearnWorkflow
 * Analyzes a run and produces a reflection
 */

import { renderReflectorPrompt } from '../../prompts/reflector.js';
import { callOpenAIWithSchema } from '../../services/openai-client.js';
import { ReflectionSchema } from '../../schemas/llm.js';
import { z } from 'zod';

export interface ReflectorInput {
  retrieved_playbook: string;
  trajectory: string;
  ground_truth?: string;
  evaluation?: string;
  reflector_additional_instructions?: string;
}

export type Reflection = z.infer<typeof ReflectionSchema>;

/**
 * Calls the Reflector LLM to analyze a run and produce a reflection
 * @param input The reflector input containing trajectory, playbook, and optional ground truth/evaluation
 * @returns The reflection output from the LLM
 * @throws Error if the LLM refuses to respond or if validation fails
 */
export async function callReflectorLLM(
  input: ReflectorInput
): Promise<Reflection> {
  // Render the prompt using the template
  const prompt = renderReflectorPrompt({
    retrievedPlaybook: input.retrieved_playbook,
    trajectory: input.trajectory,
    groundTruth: input.ground_truth,
    evaluation: input.evaluation,
    reflectorAdditionalInstructions: input.reflector_additional_instructions,
  });

  // Call OpenAI with structured output
  const reflection = await callOpenAIWithSchema(
    prompt,
    ReflectionSchema,
    'Reflection',
    0.7
  );

  // Validate that all bullet tag IDs exist in retrieved_playbook
  const invalidBulletIds: string[] = [];

  for (const bulletTag of reflection.bullet_tags) {
    if (!input.retrieved_playbook.includes(bulletTag.id)) {
      invalidBulletIds.push(bulletTag.id);
    }
  }

  if (invalidBulletIds.length > 0) {
    throw new Error(
      `The following bullet IDs in bullet_tags do not exist in retrieved_playbook: ${invalidBulletIds.join(', ')}.`
    );
  }

  return reflection;
}
