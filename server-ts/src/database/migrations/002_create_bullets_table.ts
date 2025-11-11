import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Create bullets table
  await knex.schema.createTable('bullets', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('playbook_id')
      .notNullable()
      .references('id')
      .inTable('playbooks')
      .onDelete('CASCADE');
    table.text('content').notNullable();
    table
      .jsonb('bullet_metadata')
      .notNullable()
      .defaultTo(
        JSON.stringify({
          helpful_count: 0,
          harmful_count: 0,
          neutral_count: 0,
        })
      );
    table
      .timestamp('created_at', { useTz: true })
      .defaultTo(knex.fn.now())
      .notNullable();
    table
      .timestamp('modified_at', { useTz: true })
      .defaultTo(knex.fn.now())
      .notNullable();

    // Add index on playbook_id for faster lookups
    table.index('playbook_id');
  });

  // Create trigger for bullets table
  await knex.raw(`
    CREATE TRIGGER update_bullets_modified_at
    BEFORE UPDATE ON bullets
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_at_column();
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Drop trigger
  await knex.raw(
    'DROP TRIGGER IF EXISTS update_bullets_modified_at ON bullets'
  );

  // Drop table
  await knex.schema.dropTableIfExists('bullets');
}
