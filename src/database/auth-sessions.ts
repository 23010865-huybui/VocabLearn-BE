import type { MigrationInterface, QueryRunner } from 'typeorm';
export const sessionTable = `CREATE TABLE auth_sessions (
 id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36) NOT NULL,
 token_hash CHAR(64) NOT NULL UNIQUE, expires_at BIGINT NOT NULL,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE)`;
export class AuthSessions1798400003000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(sessionTable + ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
  }
  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE auth_sessions');
  }
}
