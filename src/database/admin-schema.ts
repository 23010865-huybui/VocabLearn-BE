import type { MigrationInterface, QueryRunner } from 'typeorm';
export const flags = {
  users: 'locked',
  topics: 'hidden',
  vocabulary: 'hidden',
  lessons: 'hidden',
  questions: 'hidden',
};
export class AdminFlags1798400005000 implements MigrationInterface {
  async up(r: QueryRunner) {
    for (const [table, field] of Object.entries(flags))
      if (!(await r.hasColumn(table, field)))
        await r.query(
          `ALTER TABLE ${table} ADD COLUMN ${field} INT NOT NULL DEFAULT 0`,
        );
  }
  async down(r: QueryRunner) {
    for (const [table, field] of Object.entries(flags))
      await r.query(`ALTER TABLE ${table} DROP COLUMN ${field}`);
  }
}
