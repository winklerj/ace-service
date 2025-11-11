/**
 * Generator prompt template for embedding playbook bullets into user prompts
 * Migrated from server/app/prompts/generator.j2
 */

/**
 * Metadata for a bullet point
 */
export interface BulletMetadata {
  helpful_count?: number;
  harmful_count?: number;
  neutral_count?: number;
}

/**
 * Bullet interface for generator prompt input
 */
export interface GeneratorBullet {
  id: string;
  content: string;
  metadata: BulletMetadata;
}

/**
 * Input interface for generator prompt rendering
 */
export interface GeneratorPromptInput {
  userMessage: string;
  bullets: GeneratorBullet[];
}

/**
 * Formats a single bullet with its metadata
 * Format: "[bullet_id] helpful=X harmful=Y :: content"
 */
function formatBullet(bullet: GeneratorBullet): string {
  const helpfulCount = bullet.metadata.helpful_count ?? 0;
  const harmfulCount = bullet.metadata.harmful_count ?? 0;
  return `[${bullet.id}] helpful=${helpfulCount} harmful=${harmfulCount} :: ${bullet.content}`;
}

/**
 * Formats multiple bullets as a playbook with bullet points
 * Returns empty string if no bullets provided
 */
function formatPlaybook(bullets: GeneratorBullet[]): string {
  if (bullets.length === 0) {
    return '';
  }

  const bulletTexts = bullets.map(formatBullet);
  return '- ' + bulletTexts.join('\n- ');
}

/**
 * Renders the embedded prompt with playbook context
 *
 * This function combines a user message with a formatted playbook of
 * bullets (lessons learned) wrapped in PLAYBOOK_BEGIN/PLAYBOOK_END markers.
 *
 * @param input - The user message and bullets to embed
 * @returns The complete embedded prompt with playbook context
 */
export function renderEmbeddedPrompt(input: GeneratorPromptInput): string {
  const { userMessage, bullets } = input;

  // Return just the user message if no bullets
  if (bullets.length === 0) {
    return userMessage;
  }

  const formattedPlaybook = formatPlaybook(bullets);

  // Construct the full prompt following the Jinja2 template structure
  return `${userMessage}

---

You are also provided with a curated cheatsheet of strategies, common mistakes, and proven solutions to help you solve the task effectively.

**ACE Playbook:** – Read the **Playbook** first, then execute the task by explicitly leveraging each relevant section:

**PLAYBOOK_BEGIN**

${formattedPlaybook}

**PLAYBOOK_END**
`;
}
