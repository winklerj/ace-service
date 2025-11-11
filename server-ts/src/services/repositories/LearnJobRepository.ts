import { randomUUID } from 'crypto';
import db from '../../database/client.js';

export type LearnJobStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface Reflection {
  reasoning: string;
  error_identification: string;
  root_cause_analysis: string;
  correct_approach: string;
  key_insight: string;
  bullet_tags: Array<{
    id: string;
    tag: 'harmful' | 'helpful' | 'neutral';
  }>;
}

export interface Curation {
  reasoning: string;
  operations: Array<
    | { type: 'ADD'; content: string }
    | { type: 'UPDATE'; bullet_id: string; content: string }
    | { type: 'TAG'; bullet_id: string; tag: 'helpful' | 'harmful' | 'neutral' }
    | { type: 'REMOVE'; bullet_id: string }
  >;
}

export interface LearnJob {
  id: string;
  playbook_id: string;
  status: LearnJobStatus;
  error: string | null;
  reflection: Reflection | null;
  curation: Curation | null;
  created_at: Date;
  modified_at: Date;
}

export interface LearnJobUpdateData {
  status?: LearnJobStatus;
  error?: string;
  reflection?: Reflection;
  curation?: Curation;
}

interface LearnJobRow {
  id: string;
  playbook_id: string;
  status: LearnJobStatus;
  error: string | null;
  reflection: string | Reflection | null;
  curation: string | Curation | null;
  created_at: Date;
  modified_at: Date;
}

interface LearnJobUpdateRow {
  status: LearnJobStatus;
  error?: string;
  reflection?: string;
  curation?: string;
}

export class LearnJobRepository {
  /**
   * Parse JSON field from database (can be string or object)
   */
  private parseJSON<T>(value: unknown): T | null {
    if (value === null || value === undefined) {
      return null;
    }
    if (typeof value === 'string') {
      return JSON.parse(value) as T;
    }
    return value as T;
  }

  /**
   * Transform database row to LearnJob with parsed JSON fields
   */
  private transformRow(row: LearnJobRow): LearnJob {
    return {
      ...row,
      reflection: this.parseJSON<Reflection>(row.reflection),
      curation: this.parseJSON<Curation>(row.curation),
    };
  }

  /**
   * Create a new learn job with pending status
   * @param playbookId The playbook ID this learn job belongs to
   * @returns The created learn job
   */
  async create(playbookId: string): Promise<LearnJob> {
    const id = randomUUID();
    const now = new Date();

    const [job] = await db('learn_jobs')
      .insert({
        id,
        playbook_id: playbookId,
        status: 'pending',
        error: null,
        reflection: null,
        curation: null,
        created_at: now,
        modified_at: now,
      })
      .returning('*');

    return this.transformRow(job);
  }

  /**
   * Find a learn job by ID
   * @param id The learn job ID
   * @returns The learn job with parsed JSON fields or null if not found
   */
  async findById(id: string): Promise<LearnJob | null> {
    const job = await db('learn_jobs').where({ id }).first();

    if (!job) {
      return null;
    }

    return this.transformRow(job);
  }

  /**
   * Update a learn job's status and optional fields
   * @param id The learn job ID
   * @param status The new status
   * @param error Optional error message (for failed status)
   * @param reflection Optional reflection data
   * @param curation Optional curation data
   * @returns The updated learn job
   * @throws Error if learn job not found
   */
  async updateStatus(
    id: string,
    status: LearnJobStatus,
    error?: string,
    reflection?: Reflection,
    curation?: Curation
  ): Promise<LearnJob> {
    // Check if learn job exists
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Learn job with id ${id} not found`);
    }

    const updateData: LearnJobUpdateRow = { status };

    if (error !== undefined) {
      updateData.error = error;
    }
    if (reflection !== undefined) {
      updateData.reflection = JSON.stringify(reflection);
    }
    if (curation !== undefined) {
      updateData.curation = JSON.stringify(curation);
    }

    const [updated] = await db('learn_jobs')
      .where({ id })
      .update(updateData)
      .returning('*');

    return this.transformRow(updated);
  }

  /**
   * Find all learn jobs for a specific playbook
   * @param playbookId The playbook ID
   * @returns Array of learn jobs ordered by creation date (newest first)
   */
  async findByPlaybookId(playbookId: string): Promise<LearnJob[]> {
    const jobs = await db('learn_jobs')
      .where({ playbook_id: playbookId })
      .select('*')
      .orderBy('created_at', 'desc');

    return jobs.map((job: LearnJobRow) => this.transformRow(job));
  }
}

// Export singleton instance
export const learnJobRepository = new LearnJobRepository();
