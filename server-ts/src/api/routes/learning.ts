import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { DBOS } from '@dbos-inc/dbos-sdk';
import { LearnRequestSchema } from '../../schemas/api.js';
import { learnJobRepository } from '../../services/repositories/LearnJobRepository.js';
import { LearnWorkflow } from '../../workflows/LearnWorkflow.js';
import { LearnWorkflowInput } from '../../workflows/utils/workflow-types.js';

// Create app with playbook_id parameter in path
const app = new Hono<{ Variables: { playbookId: string } }>();

/**
 * POST /
 * Start a learn workflow for an episode
 */
app.post('/', zValidator('json', LearnRequestSchema), async (c) => {
  const playbookId = c.req.param('playbookId');
  if (!playbookId) {
    return c.json({ error: 'playbookId is required' }, 400);
  }

  const data = c.req.valid('json');

  // Create learn job record with pending status
  const learnJob = await learnJobRepository.create(playbookId);
  const learnJobId = learnJob.id;

  // Prepare workflow input
  const workflowInput: LearnWorkflowInput = {
    playbook_id: playbookId,
    learn_job_id: learnJobId,
    user_message: data.user_message,
    trajectory: data.trajectory,
    ground_truth: data.ground_truth,
    evaluation: data.evaluation,
    reflector_additional_instructions: data.reflector_additional_instructions,
    curator_additional_instructions: data.curator_additional_instructions,
  };

  // Start workflow asynchronously with workflow ID = learn job ID (for idempotency)
  await DBOS.startWorkflow(LearnWorkflow, {
    workflowID: learnJobId,
  }).learnWorkflow(workflowInput);

  // Return learn job ID immediately
  return c.json({ learn_job_id: learnJobId }, 201);
});

/**
 * GET /:learnJobId
 * Get the status of a learn job
 */
app.get('/:learnJobId', async (c) => {
  const playbookId = c.req.param('playbookId');
  const learnJobId = c.req.param('learnJobId');

  // Query learn_jobs table
  const learnJob = await learnJobRepository.findById(learnJobId);

  // Check if job exists and belongs to this playbook
  if (!learnJob || learnJob.playbook_id !== playbookId) {
    return c.json({ error: 'Learn job not found' }, 404);
  }

  // Return job with parsed JSON fields (already handled by repository)
  return c.json({ learn_job: learnJob });
});

export default app;
