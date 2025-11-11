import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Create learn_jobs table
  await knex.schema.createTable('learn_jobs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('playbook_id')
      .notNullable()
      .references('id')
      .inTable('playbooks')
      .onDelete('CASCADE');
    table.string('status', 50).notNullable();
    table.text('error').nullable();
    table.jsonb('reflection').nullable();
    table.jsonb('curation').nullable();
    table
      .timestamp('created_at', { useTz: true })
      .defaultTo(knex.fn.now())
      .notNullable();
    table
      .timestamp('modified_at', { useTz: true })
      .defaultTo(knex.fn.now())
      .notNullable();

    // Add indexes for common queries
    table.index('playbook_id');
    table.index('status');
  });

  // Create trigger for learn_jobs table
  await knex.raw(`
    CREATE TRIGGER update_learn_jobs_modified_at
    BEFORE UPDATE ON learn_jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_at_column();
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Drop trigger
  await knex.raw(
    'DROP TRIGGER IF EXISTS update_learn_jobs_modified_at ON learn_jobs'
  );

  // Drop table
  await knex.schema.dropTableIfExists('learn_jobs');
}
