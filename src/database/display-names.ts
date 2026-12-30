import type { MigrationInterface, QueryRunner } from 'typeorm';
import type { DatabaseSync } from 'node:sqlite';

export function cleanName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/gu, ' ');
}
export function nameKey(name: string) {
  return cleanName(name).toLowerCase().normalize('NFC');
}

// Reserve each existing name once. Leave legacy duplicates unchanged.
const existing = 'SELECT id,display_name FROM users ORDER BY created_at,id';
const update = 'UPDATE users SET display_name_key=? WHERE id=?';
function* reservations(rows: Record<string, unknown>[]) {
  const seen = new Set<string>();
  for (const row of rows) {
    const key = nameKey(String(row.display_name));
    if (seen.has(key)) continue;
    seen.add(key);
    yield [key, String(row.id)];
  }
}
export function installDisplayNames(db: DatabaseSync) {
  if (
    db
      .prepare('PRAGMA table_info(users)')
      .all()
      .some((c) => c.name === 'display_name_key')
  )
    return;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec('ALTER TABLE users ADD COLUMN display_name_key TEXT');
    const statement = db.prepare(update);
    for (const args of reservations(db.prepare(existing).all()))
      statement.run(...args);
    db.exec(
      'CREATE UNIQUE INDEX uq_users_display_name_key ON users(display_name_key); COMMIT',
    );
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export class DisplayNames1798400006000 implements MigrationInterface {
  async up(r: QueryRunner) {
    if (!(await r.hasColumn('users', 'display_name_key')))
      await r.query(
        'ALTER TABLE users ADD COLUMN display_name_key VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL',
      );
    for (const args of reservations(await r.query(existing)))
      await r.query(update, args);
    if (
      !(await r.getTable('users'))?.indices.some(
        (i) => i.name === 'uq_users_display_name_key',
      )
    )
      await r.query(
        'CREATE UNIQUE INDEX uq_users_display_name_key ON users(display_name_key)',
      );
  }
  async down(r: QueryRunner) {
    await r.query('ALTER TABLE users DROP COLUMN display_name_key');
  }
}
