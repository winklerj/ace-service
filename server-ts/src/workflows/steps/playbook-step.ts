/**
 * Playbook step function for LearnWorkflow
 * Retrieves and formats the global playbook
 */

import {
  bulletRepository,
  type Bullet,
} from '../../services/repositories/BulletRepository.js';

/**
 * Retrieves all bullets from a playbook and formats them for LLM consumption
 * Format: "[id] helpful=X harmful=Y :: content"
 * @param playbookId The playbook ID to retrieve bullets from
 * @returns Formatted playbook string or "(No bullets in playbook)" if empty
 */
export async function retrieveGlobalPlaybook(
  playbookId: string
): Promise<string> {
  const bullets = await bulletRepository.findByPlaybookId(playbookId);

  if (bullets.length === 0) {
    return '(No bullets in playbook)';
  }

  // Format bullets for playbook context
  const bulletTexts = bullets.map((bullet: Bullet) => {
    const metadata = bullet.bullet_metadata;
    return `[${bullet.id}] helpful=${metadata.helpful_count} harmful=${metadata.harmful_count} :: ${bullet.content}`;
  });

  return bulletTexts.join('\n');
}
