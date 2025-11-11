import { randomUUID } from 'crypto';
import db from '../../database/client.js';

export interface BulletMetadata {
  helpful_count: number;
  harmful_count: number;
  neutral_count: number;
}

export interface Bullet {
  id: string;
  playbook_id: string;
  content: string;
  bullet_metadata: BulletMetadata;
  created_at: Date;
  modified_at: Date;
}

interface BulletRow {
  id: string;
  playbook_id: string;
  content: string;
  bullet_metadata: string | BulletMetadata;
  created_at: Date;
  modified_at: Date;
}

type CounterType = 'helpful' | 'harmful' | 'neutral';

export class BulletRepository {
  /**
   * Parse bullet_metadata from database (can be string or object)
   */
  private parseMetadata(metadata: string | BulletMetadata): BulletMetadata {
    if (typeof metadata === 'string') {
      return JSON.parse(metadata);
    }
    return metadata;
  }

  /**
   * Create a new bullet with zero metadata counters
   * @param playbookId The playbook ID this bullet belongs to
   * @param content The bullet content
   * @returns The created bullet
   */
  async create(playbookId: string, content: string): Promise<Bullet> {
    const id = randomUUID();
    const now = new Date();
    const metadata: BulletMetadata = {
      helpful_count: 0,
      harmful_count: 0,
      neutral_count: 0,
    };

    const [bullet] = await db('bullets')
      .insert({
        id,
        playbook_id: playbookId,
        content,
        bullet_metadata: JSON.stringify(metadata),
        created_at: now,
        modified_at: now,
      })
      .returning('*');

    return {
      ...bullet,
      bullet_metadata: this.parseMetadata(bullet.bullet_metadata),
    };
  }

  /**
   * Find a bullet by ID
   * @param id The bullet ID
   * @returns The bullet or null if not found
   */
  async findById(id: string): Promise<Bullet | null> {
    const bullet = await db('bullets').where({ id }).first();

    if (!bullet) {
      return null;
    }

    return {
      ...bullet,
      bullet_metadata: this.parseMetadata(bullet.bullet_metadata),
    };
  }

  /**
   * Find all bullets for a specific playbook
   * @param playbookId The playbook ID
   * @returns Array of bullets ordered by creation date
   */
  async findByPlaybookId(playbookId: string): Promise<Bullet[]> {
    const bullets = await db('bullets')
      .where({ playbook_id: playbookId })
      .select('*')
      .orderBy('created_at', 'asc');

    return bullets.map((bullet: BulletRow) => ({
      ...bullet,
      bullet_metadata: this.parseMetadata(bullet.bullet_metadata),
    }));
  }

  /**
   * Update the content of a bullet
   * @param id The bullet ID
   * @param content The new content
   * @returns The updated bullet
   * @throws Error if bullet not found
   */
  async updateContent(id: string, content: string): Promise<Bullet> {
    // Check if bullet exists
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Bullet with id ${id} not found`);
    }

    const [updated] = await db('bullets')
      .where({ id })
      .update({ content })
      .returning('*');

    return {
      ...updated,
      bullet_metadata: this.parseMetadata(updated.bullet_metadata),
    };
  }

  /**
   * Increment a counter in the bullet's metadata
   * @param id The bullet ID
   * @param counter The counter to increment ('helpful', 'harmful', or 'neutral')
   * @returns The updated bullet
   * @throws Error if bullet not found
   */
  async incrementCounter(id: string, counter: CounterType): Promise<Bullet> {
    // Check if bullet exists
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Bullet with id ${id} not found`);
    }

    // Increment the counter
    const metadata = existing.bullet_metadata;
    const counterKey = `${counter}_count` as keyof BulletMetadata;
    metadata[counterKey] = metadata[counterKey] + 1;

    const [updated] = await db('bullets')
      .where({ id })
      .update({ bullet_metadata: JSON.stringify(metadata) })
      .returning('*');

    return {
      ...updated,
      bullet_metadata: this.parseMetadata(updated.bullet_metadata),
    };
  }

  /**
   * Delete a bullet by ID
   * @param id The bullet ID
   * @returns True if deleted, false if not found
   */
  async delete(id: string): Promise<boolean> {
    const deletedCount = await db('bullets').where({ id }).delete();

    return deletedCount > 0;
  }

  /**
   * Retrieve the top K bullets for a playbook (simple implementation)
   * For now, just returns the first K bullets ordered by creation date
   * This can be enhanced later with more sophisticated retrieval logic
   * @param playbookId The playbook ID
   * @param k The number of bullets to retrieve
   * @returns Array of up to K bullets
   */
  async retrieveTopK(playbookId: string, k: number): Promise<Bullet[]> {
    const bullets = await db('bullets')
      .where({ playbook_id: playbookId })
      .select('*')
      .orderBy('created_at', 'asc')
      .limit(k);

    return bullets.map((bullet: BulletRow) => ({
      ...bullet,
      bullet_metadata: this.parseMetadata(bullet.bullet_metadata),
    }));
  }
}

// Export singleton instance
export const bulletRepository = new BulletRepository();
