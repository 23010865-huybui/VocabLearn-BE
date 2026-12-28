import type { MigrationInterface, QueryRunner } from 'typeorm';

export const tables = {
  users: `id VARCHAR(36) PRIMARY KEY, email VARCHAR(254) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL, display_name VARCHAR(100) NOT NULL,
 role VARCHAR(10) NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')),
 created_at BIGINT NOT NULL`,
  topics: 'id VARCHAR(36) PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE',
  vocabulary: `id VARCHAR(36) PRIMARY KEY, word VARCHAR(128) NOT NULL,
 part_of_speech VARCHAR(32) NOT NULL, meaning VARCHAR(512) NOT NULL,
 example TEXT NOT NULL, audio_url TEXT, cefr CHAR(2) NOT NULL CHECK(cefr IN ('A1','A2','B1','B2','C1','C2'))`,
  lessons: `id VARCHAR(36) PRIMARY KEY, topic_id VARCHAR(36) NOT NULL, title VARCHAR(200) NOT NULL,
 FOREIGN KEY(topic_id) REFERENCES topics(id)`,
  lesson_cards: `lesson_id VARCHAR(36) NOT NULL, card_id VARCHAR(36) NOT NULL,
 position_no INT NOT NULL, PRIMARY KEY(lesson_id,card_id), UNIQUE(lesson_id,position_no),
 FOREIGN KEY(lesson_id) REFERENCES lessons(id), FOREIGN KEY(card_id) REFERENCES vocabulary(id)`,
  notebook_entries: `user_id VARCHAR(36) NOT NULL, card_id VARCHAR(36) NOT NULL,
 note TEXT, saved_at BIGINT NOT NULL, PRIMARY KEY(user_id,card_id),
 FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(card_id) REFERENCES vocabulary(id)`,
  review_progress: `user_id VARCHAR(36) NOT NULL, card_id VARCHAR(36) NOT NULL,
 repetitions INT NOT NULL DEFAULT 0, days INT NOT NULL DEFAULT 0, ease DOUBLE NOT NULL DEFAULT 2.5,
 due BIGINT NOT NULL, PRIMARY KEY(user_id,card_id),
 FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(card_id) REFERENCES vocabulary(id)`,
  study_sessions: `id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36) NOT NULL,
 lesson_id VARCHAR(36) NOT NULL, started_at BIGINT NOT NULL, finished_at BIGINT,
 FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(lesson_id) REFERENCES lessons(id), UNIQUE(id,lesson_id)`,
  review_events: `id VARCHAR(36) PRIMARY KEY, session_id VARCHAR(36) NOT NULL,
 lesson_id VARCHAR(36) NOT NULL, card_id VARCHAR(36) NOT NULL,
 quality INT NOT NULL CHECK(quality IN (1,3,4,5)), reviewed_at BIGINT NOT NULL,
 FOREIGN KEY(session_id,lesson_id) REFERENCES study_sessions(id,lesson_id),
 FOREIGN KEY(lesson_id,card_id) REFERENCES lesson_cards(lesson_id,card_id)`,
  quizzes: `id VARCHAR(36) PRIMARY KEY, lesson_id VARCHAR(36) NOT NULL, title VARCHAR(200) NOT NULL,
 FOREIGN KEY(lesson_id) REFERENCES lessons(id)`,
  questions: `id VARCHAR(36) PRIMARY KEY, quiz_id VARCHAR(36) NOT NULL, prompt TEXT NOT NULL,
 FOREIGN KEY(quiz_id) REFERENCES quizzes(id), UNIQUE(id,quiz_id)`,
  answer_options: `question_id VARCHAR(36) NOT NULL, option_no INT NOT NULL, content TEXT NOT NULL,
 PRIMARY KEY(question_id,option_no), FOREIGN KEY(question_id) REFERENCES questions(id)`,
  answer_keys: `question_id VARCHAR(36) PRIMARY KEY, option_no INT NOT NULL,
 FOREIGN KEY(question_id,option_no) REFERENCES answer_options(question_id,option_no)`,
  quiz_attempts: `id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36) NOT NULL, quiz_id VARCHAR(36) NOT NULL,
 started_at BIGINT NOT NULL, submitted_at BIGINT, UNIQUE(id,quiz_id),
 FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(quiz_id) REFERENCES quizzes(id)`,
  quiz_answers: `attempt_id VARCHAR(36) NOT NULL, quiz_id VARCHAR(36) NOT NULL,
 question_id VARCHAR(36) NOT NULL, option_no INT NOT NULL,
 correct INT NOT NULL CHECK(correct IN (0,1)), PRIMARY KEY(attempt_id,question_id),
 FOREIGN KEY(attempt_id,quiz_id) REFERENCES quiz_attempts(id,quiz_id),
 FOREIGN KEY(question_id,quiz_id) REFERENCES questions(id,quiz_id),
 FOREIGN KEY(question_id,option_no) REFERENCES answer_options(question_id,option_no)`,
};

export function schemaSql(mysql: boolean) {
  const suffix = mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
  return [
    ...Object.entries(tables).map(
      ([name, fields]) =>
        `CREATE TABLE ${mysql ? '' : 'IF NOT EXISTS '}${name} (${fields})${suffix}`,
    ),
    ...[
      'review_progress(user_id,due)',
      'study_sessions(user_id,finished_at,started_at)',
      'review_events(session_id,reviewed_at)',
      'quiz_attempts(user_id,submitted_at)',
    ].map(
      (target) =>
        `CREATE INDEX ${mysql ? '' : 'IF NOT EXISTS '}idx_${target.split('(')[0]} ON ${target}`,
    ),
  ];
}
export class LearningSchema1798400001000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    for (const name of Object.keys(tables))
      if (await runner.hasTable(name))
        throw new Error('Table already exists: ' + name);
    for (const sql of schemaSql(true)) await runner.query(sql);
  }
  async down(runner: QueryRunner) {
    for (const name of Object.keys(tables).reverse())
      await runner.query('DROP TABLE ' + name);
  }
}
