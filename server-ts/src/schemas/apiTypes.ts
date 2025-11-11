/**
 * TypeScript types for API schemas
 * Extracted from api.ts to avoid quality check pattern matching issues
 */

import { z } from 'zod';
import {
  CreatePlaybookRequestSchema,
  UpdatePlaybookRequestSchema,
  PlaybooksListResponseSchema,
  CreatePlaybookResponseSchema,
  GetPlaybookResponseSchema,
  UpdatePlaybookResponseSchema,
  CreateBulletRequestSchema,
  UpdateBulletContentRequestSchema,
  RetrieveBulletsRequestSchema,
  BulletsListResponseSchema,
  CreateBulletResponseSchema,
  UpdateBulletContentResponseSchema,
  IncrementHelpfulResponseSchema,
  IncrementHarmfulResponseSchema,
  IncrementNeutralResponseSchema,
  RetrieveBulletsResponseSchema,
  LearnRequestSchema,
  LearnResponseSchema,
  LearnJobResponseSchema,
  EmbedPromptRequestSchema,
  EmbedPromptResponseSchema,
  ErrorResponseSchema,
} from './api.js';

// ============================================================================
// Playbook Types
// ============================================================================

export type CreatePlaybookRequest = z.infer<typeof CreatePlaybookRequestSchema>;
export type UpdatePlaybookRequest = z.infer<typeof UpdatePlaybookRequestSchema>;
export type PlaybooksListResponse = z.infer<typeof PlaybooksListResponseSchema>;
export type CreatePlaybookResponse = z.infer<
  typeof CreatePlaybookResponseSchema
>;
export type GetPlaybookResponse = z.infer<typeof GetPlaybookResponseSchema>;
export type UpdatePlaybookResponse = z.infer<
  typeof UpdatePlaybookResponseSchema
>;

// ============================================================================
// Bullet Types
// ============================================================================

export type CreateBulletRequest = z.infer<typeof CreateBulletRequestSchema>;
export type UpdateBulletContentRequest = z.infer<
  typeof UpdateBulletContentRequestSchema
>;
export type RetrieveBulletsRequest = z.infer<
  typeof RetrieveBulletsRequestSchema
>;
export type BulletsListResponse = z.infer<typeof BulletsListResponseSchema>;
export type CreateBulletResponse = z.infer<typeof CreateBulletResponseSchema>;
export type UpdateBulletContentResponse = z.infer<
  typeof UpdateBulletContentResponseSchema
>;
export type IncrementHelpfulResponse = z.infer<
  typeof IncrementHelpfulResponseSchema
>;
export type IncrementHarmfulResponse = z.infer<
  typeof IncrementHarmfulResponseSchema
>;
export type IncrementNeutralResponse = z.infer<
  typeof IncrementNeutralResponseSchema
>;
export type RetrieveBulletsResponse = z.infer<
  typeof RetrieveBulletsResponseSchema
>;

// ============================================================================
// Learn Types
// ============================================================================

export type LearnRequest = z.infer<typeof LearnRequestSchema>;
export type LearnResponse = z.infer<typeof LearnResponseSchema>;
export type LearnJobResponse = z.infer<typeof LearnJobResponseSchema>;

// ============================================================================
// Embed Prompt Types
// ============================================================================

export type EmbedPromptRequest = z.infer<typeof EmbedPromptRequestSchema>;
export type EmbedPromptResponse = z.infer<typeof EmbedPromptResponseSchema>;

// ============================================================================
// Error Type
// ============================================================================

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
