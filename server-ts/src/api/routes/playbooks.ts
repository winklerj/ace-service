import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { playbookRepository } from '../../services/repositories/PlaybookRepository.js';
import { bulletRepository } from '../../services/repositories/BulletRepository.js';
import {
  CreatePlaybookRequestSchema,
  UpdatePlaybookRequestSchema,
  EmbedPromptRequestSchema,
} from '../../schemas/api.js';
import {
  renderEmbeddedPrompt,
  GeneratorBullet,
} from '../../prompts/generator.js';

const app = new Hono();

/**
 * GET /playbooks
 * List all playbooks
 */
app.get('/', async (c) => {
  const playbooks = await playbookRepository.findAll();
  return c.json({ playbooks });
});

/**
 * POST /playbooks
 * Create a new playbook
 */
app.post('/', zValidator('json', CreatePlaybookRequestSchema), async (c) => {
  const data = c.req.valid('json');
  const playbook = await playbookRepository.create(data.name, data.description);
  return c.json({ playbook }, 201);
});

/**
 * GET /playbooks/:id
 * Get or create a playbook by ID
 */
app.get('/:id', async (c) => {
  const id = c.req.param('id');
  const playbook = await playbookRepository.getOrCreate(id);
  return c.json({ playbook });
});

/**
 * PATCH /playbooks/:id
 * Update an existing playbook
 */
app.patch(
  '/:id',
  zValidator('json', UpdatePlaybookRequestSchema),
  async (c) => {
    const id = c.req.param('id');
    const data = c.req.valid('json');

    try {
      const playbook = await playbookRepository.update(id, data);
      return c.json({ playbook });
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        return c.json({ error: error.message }, 404);
      }
      throw error;
    }
  }
);

/**
 * POST /playbooks/:playbookId/embed_prompt
 * Enriches a user prompt with playbook bullets
 */
app.post(
  '/:playbookId/embed_prompt',
  zValidator('json', EmbedPromptRequestSchema),
  async (c) => {
    const playbookId = c.req.param('playbookId');
    const data = c.req.valid('json');

    try {
      // Retrieve top K bullets for this playbook
      const bullets = await bulletRepository.retrieveTopK(playbookId, data.k);

      // Format bullets for generator template
      const formattedBullets: GeneratorBullet[] = bullets.map((bullet) => ({
        id: bullet.id,
        content: bullet.content,
        metadata: {
          helpful_count: bullet.bullet_metadata.helpful_count,
          harmful_count: bullet.bullet_metadata.harmful_count,
          neutral_count: bullet.bullet_metadata.neutral_count,
        },
      }));

      // Use generator template to embed bullets into prompt
      const enrichedPrompt = renderEmbeddedPrompt({
        userMessage: data.prompt,
        bullets: formattedBullets,
      });

      // Return enriched prompt
      return c.json({
        prompt: enrichedPrompt,
      });
    } catch (error) {
      if (error instanceof Error) {
        return c.json({ error: error.message }, 400);
      }
      throw error;
    }
  }
);

export default app;
