import type { MigrationInterface, QueryRunner } from 'typeorm';
import type { DatabaseSync } from 'node:sqlite';
const columns = { birth_date: 'CHAR(10)', avatar_rgba: 'MEDIUMTEXT' };
const contactColumns = {
  phone: 'VARCHAR(16)',
  gender: 'VARCHAR(16)',
  hometown: 'VARCHAR(120)',
};
export function installProfileDetails(db: DatabaseSync) {
  const existing = db.prepare('PRAGMA table_info(users)').all();
  for (const col of Object.keys({ ...columns, ...contactColumns }))
    if (!existing.some((c) => c.name === col))
      db.exec('ALTER TABLE users ADD COLUMN ' + col + ' TEXT');
}
export class ProfileDetails1798400007000 implements MigrationInterface {
  async up(r: QueryRunner) {
    for (const [col, type] of Object.entries(columns))
      if (!(await r.hasColumn('users', col)))
        await r.query(
          'ALTER TABLE users ADD COLUMN ' + col + ' ' + type + ' NULL',
        );
  }
  async down(r: QueryRunner) {
    await r.query(
      'ALTER TABLE users DROP COLUMN birth_date, DROP COLUMN avatar_rgba',
    );
  }
}

export class ProfileContact1798400008000 implements MigrationInterface {
  async up(r: QueryRunner) {
    for (const [col, type] of Object.entries(contactColumns))
      if (!(await r.hasColumn('users', col)))
        await r.query(
          'ALTER TABLE users ADD COLUMN ' + col + ' ' + type + ' NULL',
        );
  }
  async down(r: QueryRunner) {
    await r.query(
      'ALTER TABLE users DROP COLUMN phone,DROP COLUMN gender,DROP COLUMN hometown',
    );
  }
}
