import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { bulletRepository } from '../../services/repositories/BulletRepository.js';
import {
  CreateBulletRequestSchema,
  UpdateBulletContentRequestSchema,
  RetrieveBulletsRequestSchema,
} from '../../schemas/api.js';

// Create app with playbook_id parameter in path
const app = new Hono<{ Variables: { playbookId: string } }>();

/**
 * GET /
 * List all bullets for a playbook
 */
app.get('/', async (c) => {
  const playbookId = c.req.param('playbookId')!;
  const bullets = await bulletRepository.findByPlaybookId(playbookId);
  return c.json({ bullets });
});

/**
 * POST /
 * Create a new bullet
 */
app.post('/', zValidator('json', CreateBulletRequestSchema), async (c) => {
  const playbookId = c.req.param('playbookId')!;
  const data = c.req.valid('json');
  const bullet = await bulletRepository.create(playbookId, data.content);
  return c.json({ bullet }, 201);
});

/**
 * PATCH /:bulletId/content
 * Update the content of a bullet
 */
app.patch(
  '/:bulletId/content',
  zValidator('json', UpdateBulletContentRequestSchema),
  async (c) => {
    const bulletId = c.req.param('bulletId');
    const data = c.req.valid('json');

    try {
      const bullet = await bulletRepository.updateContent(
        bulletId,
        data.content
      );
      return c.json({ bullet });
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        return c.json({ error: error.message }, 404);
      }
      throw error;
    }
  }
);

/**
 * POST /:bulletId/increment_helpful
 * Increment the helpful counter for a bullet
 */
app.post('/:bulletId/increment_helpful', async (c) => {
  const bulletId = c.req.param('bulletId');

  try {
    const bullet = await bulletRepository.incrementCounter(bulletId, 'helpful');
    return c.json({ bullet });
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      return c.json({ error: error.message }, 404);
    }
    throw error;
  }
});

/**
 * POST /:bulletId/increment_harmful
 * Increment the harmful counter for a bullet
 */
app.post('/:bulletId/increment_harmful', async (c) => {
  const bulletId = c.req.param('bulletId');

  try {
    const bullet = await bulletRepository.incrementCounter(bulletId, 'harmful');
    return c.json({ bullet });
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      return c.json({ error: error.message }, 404);
    }
    throw error;
  }
});

/**
 * POST /:bulletId/increment_neutral
 * Increment the neutral counter for a bullet
 */
app.post('/:bulletId/increment_neutral', async (c) => {
  const bulletId = c.req.param('bulletId');

  try {
    const bullet = await bulletRepository.incrementCounter(bulletId, 'neutral');
    return c.json({ bullet });
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      return c.json({ error: error.message }, 404);
    }
    throw error;
  }
});

/**
 * POST /retrieve
 * Retrieve top k bullets for a playbook
 */
app.post(
  '/retrieve',
  zValidator('json', RetrieveBulletsRequestSchema),
  async (c) => {
    const playbookId = c.req.param('playbookId')!;
    const data = c.req.valid('json');
    const k = data.k || 10;

    const retrieved_bullets = await bulletRepository.retrieveTopK(
      playbookId,
      k
    );
    return c.json({ retrieved_bullets });
  }
);

/**
 * DELETE /:bulletId
 * Delete a bullet
 */
app.delete('/:bulletId', async (c) => {
  const bulletId = c.req.param('bulletId');

  const deleted = await bulletRepository.delete(bulletId);

  if (!deleted) {
    return c.json({ error: 'Bullet not found' }, 404);
  }

  return c.json({ message: 'Bullet deleted successfully' }, 200);
});

export default app;
