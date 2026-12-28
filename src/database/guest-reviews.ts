import type { MigrationInterface, QueryRunner } from 'typeorm';
export const guestTable = `CREATE TABLE IF NOT EXISTS guest_reviews (
 learner VARCHAR(64) NOT NULL, word VARCHAR(128) NOT NULL,
 memory_level INT NOT NULL CHECK(memory_level BETWEEN 0 AND 5),
 due BIGINT NOT NULL, retry_at BIGINT NOT NULL, revision INT NOT NULL,
 PRIMARY KEY(learner,word))`;
export class GuestReviews1798400002000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(
      guestTable.replace('IF NOT EXISTS ', '') +
        ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
  }
  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE guest_reviews');
  }
}
