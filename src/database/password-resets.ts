import type { MigrationInterface, QueryRunner } from 'typeorm';
export const resetTable = `CREATE TABLE IF NOT EXISTS password_resets (
 user_id VARCHAR(36) PRIMARY KEY,
 token_hash CHAR(64) NOT NULL UNIQUE,
 expires_at BIGINT NOT NULL,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE)`;
export class PasswordResets1798400004000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(resetTable + ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
  }
  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE password_resets');
  }
}
