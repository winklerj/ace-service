/**
 * Zod schemas for core domain models
 * Migrated from server/app/schemas.py Pydantic models
 */

import { z } from 'zod';

/**
 * BulletMetadata Schema
 * The metadata for a bullet point and its influence on subsequent runs
 */
export const BulletMetadataSchema = z
  .object({
    helpful_count: z
      .number()
      .int()
      .nonnegative()
      .default(0)
      .describe('Count of times this bullet has been tagged helpful'),
    harmful_count: z
      .number()
      .int()
      .nonnegative()
      .default(0)
      .describe('Count of times this bullet has been tagged harmful'),
    neutral_count: z
      .number()
      .int()
      .nonnegative()
      .default(0)
      .describe('Count of times this bullet has been tagged neutral'),
  })
  .passthrough(); // Allows extra fields (equivalent to Pydantic's Config.extra = "allow")

/**
 * Playbook Schema
 * Represent data in postgres
 */
export const PlaybookSchema = z.object({
  id: z.string().uuid().describe('The unique id of the playbook.'),
  created_at: z.coerce
    .date()
    .describe('The date and time the playbook was created.'),
  modified_at: z.coerce
    .date()
    .describe('The date and time the playbook was last modified.'),
  name: z.string().nullable().describe('The name of the playbook.'),
  description: z
    .string()
    .nullable()
    .describe('The description of the playbook.'),
});

/**
 * Bullet Schema
 * A bullet point representing the a lesson learned from a run.
 */
export const BulletSchema = z.object({
  id: z.string().uuid().describe('Unique id of the bullet'),
  playbook_id: z
    .string()
    .uuid()
    .describe('The id of the playbook the bullet belongs to.'),
  content: z
    .string()
    .describe('Content containing lesson and guidance earned from prior runs'),
  bullet_metadata: BulletMetadataSchema.describe(
    'Metadata pertaining to the bullet'
  ),
  created_at: z.coerce
    .date()
    .describe('The date and time the bullet was created.'),
  modified_at: z.coerce
    .date()
    .describe('The date and time the bullet was last modified.'),
});

/**
 * LearnJob Schema
 * A job to track progress of the learn_workflow workflow.
 */
export const LearnJobSchema = z.object({
  id: z.string().uuid().describe('The id of the job.'),
  playbook_id: z
    .string()
    .uuid()
    .describe('The id of the playbook this job belongs to.'),
  status: z
    .enum(['pending', 'running', 'completed', 'failed'])
    .describe('The status of the job.'),
  error: z.string().nullable().describe('Error message if the job failed.'),
  reflection: z
    .any()
    .nullable()
    .describe('Output from the reflector activity.'),
  curation: z.any().nullable().describe('Output from the curator activity.'),
  created_at: z.coerce
    .date()
    .describe('The date and time the job was created.'),
  modified_at: z.coerce
    .date()
    .describe('The date and time the job was last modified.'),
});

// Export TypeScript types
export type BulletMetadata = z.infer<typeof BulletMetadataSchema>;
export type Playbook = z.infer<typeof PlaybookSchema>;
export type Bullet = z.infer<typeof BulletSchema>;
export type LearnJob = z.infer<typeof LearnJobSchema>;
