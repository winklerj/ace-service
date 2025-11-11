import { randomUUID } from 'crypto';
import db from '../../database/client.js';

export interface Playbook {
  id: string;
  created_at: Date;
  modified_at: Date;
  name: string | null;
  description: string | null;
}

export interface PlaybookCreateData {
  name?: string;
  description?: string;
}

export interface PlaybookUpdateData {
  name?: string;
  description?: string;
}

export class PlaybookRepository {
  /**
   * Create a new playbook
   * @param name Optional name for the playbook
   * @param description Optional description for the playbook
   * @returns The created playbook
   */
  async create(name?: string, description?: string): Promise<Playbook> {
    const id = randomUUID();
    const now = new Date();

    const [playbook] = await db('playbooks')
      .insert({
        id,
        name: name || null,
        description: description || null,
        created_at: now,
        modified_at: now,
      })
      .returning('*');

    return playbook;
  }

  /**
   * Find a playbook by ID
   * @param id The playbook ID
   * @returns The playbook or null if not found
   */
  async findById(id: string): Promise<Playbook | null> {
    const playbook = await db('playbooks').where({ id }).first();

    return playbook || null;
  }

  /**
   * Get all playbooks ordered by creation date (newest first)
   * @returns Array of playbooks
   */
  async findAll(): Promise<Playbook[]> {
    const playbooks = await db('playbooks')
      .select('*')
      .orderBy('created_at', 'desc');

    return playbooks;
  }

  /**
   * Update a playbook's name and/or description
   * @param id The playbook ID
   * @param data Update data containing name and/or description
   * @returns The updated playbook
   * @throws Error if playbook not found
   */
  async update(id: string, data: PlaybookUpdateData): Promise<Playbook> {
    // Check if playbook exists
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Playbook with id ${id} not found`);
    }

    const updateData: Partial<Playbook> = {};
    if (data.name !== undefined) {
      updateData.name = data.name;
    }
    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    const [updated] = await db('playbooks')
      .where({ id })
      .update(updateData)
      .returning('*');

    return updated;
  }

  /**
   * Delete a playbook by ID
   * @param id The playbook ID
   * @returns True if deleted, false if not found
   */
  async delete(id: string): Promise<boolean> {
    const deletedCount = await db('playbooks').where({ id }).delete();

    return deletedCount > 0;
  }

  /**
   * Get an existing playbook by ID or create a new one if it doesn't exist
   * @param id Optional playbook ID. If not provided or not found, creates new playbook
   * @returns The existing or newly created playbook
   */
  async getOrCreate(id?: string): Promise<Playbook> {
    if (id) {
      const existing = await this.findById(id);
      if (existing) {
        return existing;
      }
    }

    // Create new playbook if id not provided or not found
    return this.create();
  }
}

// Export singleton instance
export const playbookRepository = new PlaybookRepository();
