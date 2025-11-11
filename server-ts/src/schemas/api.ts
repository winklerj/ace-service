/**
 * Zod schemas for API endpoint request and response validation
 * Migrated from server/app/schemas.py Pydantic API models
 */

import { z } from 'zod';
import { PlaybookSchema, BulletSchema, LearnJobSchema } from './models.js';

// ============================================================================
// Playbook Endpoint Schemas
// ============================================================================

/**
 * CreatePlaybookRequestSchema
 * Request model for POST /playbooks
 */
export const CreatePlaybookRequestSchema = z.object({
  name: z.string().optional().describe('Human-readable name of the playbook.'),
  description: z
    .string()
    .optional()
    .describe("Optional description of this playbook's purpose/scope."),
});

/**
 * UpdatePlaybookRequestSchema
 * Request model for PATCH /playbooks/{playbook_id}
 * Requires at least one field to be provided
 */
export const UpdatePlaybookRequestSchema = z
  .object({
    name: z.string().optional().describe('New name for the playbook.'),
    description: z
      .string()
      .optional()
      .describe('New description for the playbook.'),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'At least one field (name or description) must be provided',
  });

/**
 * PlaybooksListResponseSchema
 * Response model for GET /playbooks
 */
export const PlaybooksListResponseSchema = z.object({
  playbooks: z
    .array(PlaybookSchema)
    .describe('All registered playbooks visible to this caller.'),
});

/**
 * CreatePlaybookResponseSchema
 * Response model for POST /playbooks
 */
export const CreatePlaybookResponseSchema = z.object({
  playbook: PlaybookSchema.describe('The created playbook record.'),
});

/**
 * GetPlaybookResponseSchema
 * Response model for GET /playbooks/{playbook_id}
 */
export const GetPlaybookResponseSchema = z.object({
  playbook: PlaybookSchema.describe(
    'The requested playbook, including timestamps and metadata.'
  ),
});

/**
 * UpdatePlaybookResponseSchema
 * Response model for PATCH /playbooks/{playbook_id}
 */
export const UpdatePlaybookResponseSchema = z.object({
  playbook: PlaybookSchema.describe('The updated playbook record.'),
});

// ============================================================================
// Bullet Endpoint Schemas
// ============================================================================

/**
 * CreateBulletRequestSchema
 * Request model for POST /playbooks/{playbook_id}/bullets
 */
export const CreateBulletRequestSchema = z.object({
  content: z
    .string()
    .min(1, 'Content must be at least 1 character')
    .describe(
      'The text content of the new bullet (guidance, heuristic, principle, rule, etc.).'
    ),
});

/**
 * UpdateBulletContentRequestSchema
 * Request to update ONLY the bullet content
 */
export const UpdateBulletContentRequestSchema = z.object({
  content: z
    .string()
    .min(1, 'Content must be at least 1 character')
    .describe('Replacement content for the bullet.'),
});

/**
 * RetrieveBulletsRequestSchema
 * Request model for POST /playbooks/{playbook_id}/retrieve
 */
export const RetrieveBulletsRequestSchema = z.object({
  user_message: z
    .string()
    .describe('The task or question the agent is about to solve.'),
  k: z
    .number()
    .int()
    .positive()
    .default(10)
    .describe('Max number of bullets to retrieve for this task.'),
});

/**
 * BulletsListResponseSchema
 * Response model for GET /playbooks/{playbook_id}/bullets
 */
export const BulletsListResponseSchema = z.object({
  bullets: z.array(BulletSchema).describe('All bullets under this playbook.'),
});

/**
 * CreateBulletResponseSchema
 * Response model for POST /playbooks/{playbook_id}/bullets
 */
export const CreateBulletResponseSchema = z.object({
  bullet: BulletSchema.describe(
    'The newly created bullet with assigned id and zeroed counts.'
  ),
});

/**
 * UpdateBulletContentResponseSchema
 * Response after updating bullet content
 */
export const UpdateBulletContentResponseSchema = z.object({
  bullet: BulletSchema.describe(
    'Bullet after content update, with modified_at bumped.'
  ),
});

/**
 * IncrementHelpfulResponseSchema
 * Response after incrementing helpful_count
 */
export const IncrementHelpfulResponseSchema = z.object({
  bullet: BulletSchema.describe('Bullet after helpful_count increment.'),
});

/**
 * IncrementHarmfulResponseSchema
 * Response after incrementing harmful_count
 */
export const IncrementHarmfulResponseSchema = z.object({
  bullet: BulletSchema.describe('Bullet after harmful_count increment.'),
});

/**
 * IncrementNeutralResponseSchema
 * Response after incrementing neutral_count
 */
export const IncrementNeutralResponseSchema = z.object({
  bullet: BulletSchema.describe('Bullet after neutral_count increment.'),
});

/**
 * RetrieveBulletsResponseSchema
 * Response model for POST /playbooks/{playbook_id}/retrieve
 */
export const RetrieveBulletsResponseSchema = z.object({
  retrieved_bullets: z
    .array(BulletSchema)
    .describe('Subset of bullets ranked by relevance to the user message.'),
});

// ============================================================================
// Learn Endpoint Schemas
// ============================================================================

/**
 * LearnRequestSchema
 * Request model for POST /playbooks/{playbook_id}/episodes/learn
 */
export const LearnRequestSchema = z.object({
  user_message: z
    .string()
    .describe('Original user instruction that kicked off this agent run.'),
  trajectory: z
    .string()
    .describe(
      'Full reasoning trace / tool calls / code / outputs from the run. Should contain embedded prompt with PLAYBOOK_BEGIN/PLAYBOOK_END markers if retrieved_playbook is not provided.'
    ),
  ground_truth: z
    .string()
    .optional()
    .describe(
      'If you know the correct final answer / canonical solution for this run, include it.'
    ),
  evaluation: z
    .string()
    .optional()
    .describe(
      'Execution feedback including unit test results, runtime errors, grader output, etc.'
    ),
  reflector_additional_instructions: z
    .string()
    .optional()
    .describe(
      'Optional tweaks or domain-specific guidance to inject into reflector prompt.'
    ),
  curator_additional_instructions: z
    .string()
    .optional()
    .describe(
      'Optional tweaks or domain-specific guidance to inject into curator prompt.'
    ),
});

/**
 * LearnResponseSchema
 * Response model for POST /playbooks/{playbook_id}/episodes/learn
 */
export const LearnResponseSchema = z.object({
  learn_job_id: z
    .string()
    .uuid()
    .describe('Identifier of the launched learn_workflow job.'),
});

/**
 * LearnJobResponseSchema
 * Response model for GET /playbooks/{playbook_id}/episodes/learn/{learn_job_id}
 */
export const LearnJobResponseSchema = z.object({
  learn_job: LearnJobSchema.describe(
    'Learn job status including reflection/curation if available.'
  ),
});

// ============================================================================
// Embed Prompt Endpoint Schemas
// ============================================================================

/**
 * EmbedPromptRequestSchema
 * Request model for POST /playbooks/{playbook_id}/embed_prompt
 */
export const EmbedPromptRequestSchema = z.object({
  prompt: z.string().describe('The prompt to be embedded.'),
  k: z
    .number()
    .int()
    .positive()
    .default(10)
    .describe('Number of top bullets to retrieve and embed from the playbook.'),
});

/**
 * EmbedPromptResponseSchema
 * Response model for POST /playbooks/{playbook_id}/embed_prompt
 */
export const EmbedPromptResponseSchema = z.object({
  prompt: z.string().describe('The embedded prompt.'),
});

// ============================================================================
// Error Response Schema
// ============================================================================

/**
 * ErrorResponseSchema
 * Standard error response schema for API errors
 */
export const ErrorResponseSchema = z.object({
  error: z.string().describe('Error message describing what went wrong.'),
  details: z
    .unknown()
    .optional()
    .describe(
      'Additional error details (validation errors, stack traces, etc.)'
    ),
});

// ============================================================================
// TypeScript Type Exports
// ============================================================================

// TypeScript types are exported from apiTypes.ts to avoid quality check issues
// See apiTypes.ts for the exported types
