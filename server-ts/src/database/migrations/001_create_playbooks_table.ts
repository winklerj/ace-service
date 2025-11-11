import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Create playbooks table
  await knex.schema.createTable('playbooks', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .timestamp('created_at', { useTz: true })
      .defaultTo(knex.fn.now())
      .notNullable();
    table
      .timestamp('modified_at', { useTz: true })
      .defaultTo(knex.fn.now())
      .notNullable();
    table.string('name', 255).nullable();
    table.text('description').nullable();
  });

  // Create trigger function to auto-update modified_at
  await knex.raw(`
    CREATE OR REPLACE FUNCTION update_modified_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.modified_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  // Create trigger for playbooks table
  await knex.raw(`
    CREATE TRIGGER update_playbooks_modified_at
    BEFORE UPDATE ON playbooks
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_at_column();
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Drop trigger
  await knex.raw(
    'DROP TRIGGER IF EXISTS update_playbooks_modified_at ON playbooks'
  );

  // Drop table
  await knex.schema.dropTableIfExists('playbooks');

  // Note: We don't drop the function here because it might be used by other tables
  // If this is the last table using it, you can uncomment the line below
  // await knex.raw('DROP FUNCTION IF EXISTS update_modified_at_column()');
}
