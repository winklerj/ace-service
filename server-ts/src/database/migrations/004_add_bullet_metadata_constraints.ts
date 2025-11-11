import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Add CHECK constraints to ensure counter values are non-negative
  await knex.raw(`
    ALTER TABLE bullets
    ADD CONSTRAINT check_helpful_count_non_negative
    CHECK ((bullet_metadata->>'helpful_count')::int >= 0)
  `);

  await knex.raw(`
    ALTER TABLE bullets
    ADD CONSTRAINT check_harmful_count_non_negative
    CHECK ((bullet_metadata->>'harmful_count')::int >= 0)
  `);

  await knex.raw(`
    ALTER TABLE bullets
    ADD CONSTRAINT check_neutral_count_non_negative
    CHECK ((bullet_metadata->>'neutral_count')::int >= 0)
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Remove CHECK constraints
  await knex.raw(`
    ALTER TABLE bullets
    DROP CONSTRAINT IF EXISTS check_helpful_count_non_negative
  `);

  await knex.raw(`
    ALTER TABLE bullets
    DROP CONSTRAINT IF EXISTS check_harmful_count_non_negative
  `);

  await knex.raw(`
    ALTER TABLE bullets
    DROP CONSTRAINT IF EXISTS check_neutral_count_non_negative
  `);
}
