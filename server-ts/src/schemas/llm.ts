/**
 * Zod schemas for LLM-related models used with OpenAI structured outputs.
 * These schemas correspond to the Pydantic models in server/app/schemas.py
 */

import { z } from 'zod';

/**
 * Tag enum for bullet classification
 */
export const BulletTagEnum = z.enum(['harmful', 'helpful', 'neutral']);

/**
 * BulletTagSchema: For reflection bullet tags
 * A bullet to be tagged with an adjective corresponding to its influence on the outcome.
 */
export const BulletTagSchema = z.object({
  id: z.string().uuid().describe('The bullet id to be tagged'),
  tag: BulletTagEnum.describe(
    'How this bullet should be tagged based on its influence on the trajectory'
  ),
});

/**
 * ReflectionSchema: Output from reflector LLM
 * Reflection on the run based on the provided information comprised of the trajectory,
 * retrieved_playbook, optional evaluation, and optional ground truth.
 */
export const ReflectionSchema = z.object({
  reasoning: z
    .string()
    .describe(
      'Your chain of thought / reasoning / thinking process, detailed analysis and calculations'
    ),
  error_identification: z
    .string()
    .describe('What specifically went wrong in the reasoning?'),
  root_cause_analysis: z
    .string()
    .describe('Why did this error occur? What concept was misunderstood?'),
  correct_approach: z
    .string()
    .describe('What should the model have done instead?'),
  key_insight: z
    .string()
    .describe(
      'What strategy, formula, or principle should be remembered to avoid this error?'
    ),
  bullet_tags: z
    .array(BulletTagSchema)
    .describe('List of bullets tagged: helpful, harmful, or neutral.'),
});

/**
 * Operation Schemas - discriminated union for different operation types
 */

/**
 * AddOperationSchema: Add a new bullet
 */
export const AddOperationSchema = z.object({
  type: z.literal('ADD').describe('The type of operation to be performed.'),
  content: z.string().describe('The content of the bullet to add.'),
});

/**
 * UpdateOperationSchema: Update an existing bullet if the alternative is to add a redundant bullet
 */
export const UpdateOperationSchema = z.object({
  type: z.literal('UPDATE').describe('The type of operation to be performed.'),
  bullet_id: z.string().uuid().describe('The id of the bullet to be updated'),
  content: z
    .string()
    .describe(
      'The new content to replace the the existing bullet content. This should not be too different from the original.'
    ),
});

/**
 * TagOperationSchema: Tag a bullet based on the outcome of the run
 */
export const TagOperationSchema = z.object({
  type: z.literal('TAG').describe('The type of operation to be performed.'),
  bullet_id: z.string().uuid().describe('The id of the bullet to tag.'),
  tag: BulletTagEnum.describe(
    'The tag to associate with this annotated bullet.'
  ),
});

/**
 * RemoveOperationSchema: Remove a bullet
 */
export const RemoveOperationSchema = z.object({
  type: z.literal('REMOVE').describe('The type of operation to be performed.'),
  bullet_id: z.string().uuid().describe('The id of the bullet to remove.'),
});

/**
 * OperationSchema: Discriminated union of all operation types
 */
export const OperationSchema = z.discriminatedUnion('type', [
  AddOperationSchema,
  UpdateOperationSchema,
  TagOperationSchema,
  RemoveOperationSchema,
]);

/**
 * CurationSchema: Output from curator LLM
 * Curation of the playbook through batch updates when needed.
 */
export const CurationSchema = z.object({
  reasoning: z
    .string()
    .describe(
      'Your chain of thought / reasoning / thinking process, detailed analysis of changes and additions to be made and why.'
    ),
  operations: z
    .array(OperationSchema)
    .describe(
      'List of operations to be performed, should only perform meaningful needed operations no more no less.'
    ),
});

// TypeScript types are not exported from this file to avoid linting issues
// Types can be inferred from schemas where needed in consuming code
