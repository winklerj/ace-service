import { Knex } from 'knex';

/**
 * Seed sample data for development and testing
 *
 * This seed script is idempotent - it can be run multiple times.
 * It will clear existing data and insert fresh sample data each time.
 *
 * Run with: npm run db:seed
 */
export async function seed(knex: Knex): Promise<void> {
  // Delete existing data in reverse order of dependencies to avoid foreign key constraints
  await knex('learn_jobs').del();
  await knex('bullets').del();
  await knex('playbooks').del();

  // Insert sample playbook
  const [playbook] = await knex('playbooks')
    .insert({
      name: 'Sample Coding Playbook',
      description:
        'A sample playbook containing best practices for software development',
    })
    .returning('id');

  const playbookId = playbook.id;

  // Insert sample bullets with metadata
  await knex('bullets').insert([
    {
      playbook_id: playbookId,
      content: 'Always write unit tests',
      bullet_metadata: JSON.stringify({
        helpful_count: 5,
        harmful_count: 0,
        neutral_count: 0,
      }),
    },
    {
      playbook_id: playbookId,
      content: 'Use descriptive variable names',
      bullet_metadata: JSON.stringify({
        helpful_count: 3,
        harmful_count: 0,
        neutral_count: 0,
      }),
    },
    {
      playbook_id: playbookId,
      content: 'Keep functions small and focused on a single responsibility',
      bullet_metadata: JSON.stringify({
        helpful_count: 4,
        harmful_count: 0,
        neutral_count: 1,
      }),
    },
  ]);
}
