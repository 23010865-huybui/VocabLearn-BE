import type { DatabaseSync } from 'node:sqlite';
import type { MigrationInterface, QueryRunner } from 'typeorm';

export const additions: Record<string, Record<string, string>> = {
  topics: {
    english: 'VARCHAR(100)',
    description: 'TEXT',
    image: 'TEXT',
    level: 'CHAR(2)',
  },
  vocabulary: { ipa: 'VARCHAR(160)', translation: 'TEXT', image: 'TEXT' },
  quizzes: {
    seconds: 'INT DEFAULT 300',
    amount: 'INT DEFAULT 10',
    difficulty: "CHAR(2) DEFAULT 'A1'",
  },
  questions: { explanation: 'TEXT' },
};
const owner = 'user_id VARCHAR(36) NOT NULL';
const ref = 'FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE';
const uid = 'id VARCHAR(36) PRIMARY KEY';
const card = 'card_id VARCHAR(36) NOT NULL';
const cardRef = 'FOREIGN KEY(card_id) REFERENCES vocabulary(id)';
export const platformTables = {
  question_words:
    'question_id VARCHAR(36) PRIMARY KEY,card_id VARCHAR(36) NOT NULL,FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE,FOREIGN KEY(card_id) REFERENCES vocabulary(id) ON DELETE CASCADE',
  roles: "name VARCHAR(10) PRIMARY KEY CHECK(name IN ('user','admin'))",
  learning_goals:
    owner +
    ' PRIMARY KEY, target INT NOT NULL CHECK(target BETWEEN 1 AND 100), nickname VARCHAR(50) UNIQUE, level CHAR(2),' +
    ref,
  vocabulary_sets:
    uid +
    ',' +
    owner +
    ',name VARCHAR(100) NOT NULL,UNIQUE(user_id,name),UNIQUE(id,user_id),' +
    ref,
  personal_vocabularies:
    uid +
    ',' +
    owner +
    ',set_id VARCHAR(36) NOT NULL, word VARCHAR(128) NOT NULL,meaning TEXT NOT NULL,note TEXT,UNIQUE(set_id,word),FOREIGN KEY(set_id,user_id) REFERENCES vocabulary_sets(id,user_id) ON DELETE CASCADE',
  learning_progress:
    uid +
    ',' +
    owner +
    ',' +
    card +
    ',studied BIGINT NOT NULL,quality INT NOT NULL CHECK(quality BETWEEN 0 AND 3),duration INT NOT NULL,source VARCHAR(20) NOT NULL,' +
    ref +
    ',' +
    cardRef,
  quiz_runs:
    uid +
    ',' +
    owner +
    ',lesson_id VARCHAR(36) NOT NULL,mode VARCHAR(20) NOT NULL,started BIGINT NOT NULL,seconds INT NOT NULL,payload TEXT NOT NULL,' +
    ref +
    ',FOREIGN KEY(lesson_id) REFERENCES lessons(id)',
  run_quizzes:
    'run_id VARCHAR(36) PRIMARY KEY,quiz_id VARCHAR(36),title VARCHAR(200) NOT NULL,FOREIGN KEY(run_id) REFERENCES quiz_runs(id) ON DELETE CASCADE,FOREIGN KEY(quiz_id) REFERENCES quizzes(id) ON DELETE SET NULL',
  quiz_results:
    'id VARCHAR(36) PRIMARY KEY,finished BIGINT NOT NULL,score INT NOT NULL,total INT NOT NULL,FOREIGN KEY(id) REFERENCES quiz_runs(id) ON DELETE CASCADE',
  quiz_result_details:
    'result_id VARCHAR(36) NOT NULL,position_no INT NOT NULL,answer TEXT,correct INT NOT NULL CHECK(correct IN (0,1)),PRIMARY KEY(result_id,position_no),FOREIGN KEY(result_id) REFERENCES quiz_results(id) ON DELETE CASCADE',
  achievements:
    uid +
    ',name VARCHAR(100) NOT NULL UNIQUE,threshold INT NOT NULL CHECK(threshold>0),symbol VARCHAR(40) NOT NULL',
  user_achievements:
    owner +
    ',badge_id VARCHAR(36) NOT NULL,earned BIGINT NOT NULL,PRIMARY KEY(user_id,badge_id),' +
    ref +
    ',FOREIGN KEY(badge_id) REFERENCES achievements(id) ON DELETE CASCADE',
  notifications:
    uid +
    ',title VARCHAR(150) NOT NULL,content TEXT NOT NULL,created BIGINT NOT NULL',
  feedbacks:
    uid +
    ',' +
    owner +
    ',category VARCHAR(50) NOT NULL,content TEXT NOT NULL,reply TEXT,status INT NOT NULL CHECK(status BETWEEN 0 AND 2),created BIGINT NOT NULL,' +
    ref,
  learning_settings:
    'id INT PRIMARY KEY,xp INT NOT NULL CHECK(xp BETWEEN 1 AND 100),ranking INT NOT NULL CHECK(ranking IN (0,1))',
  platform_versions: 'version_id INT PRIMARY KEY',
};
export const views = {
  favorites: 'SELECT * FROM notebook_entries',
  review_schedules: 'SELECT * FROM review_progress',
  vocabularies: 'SELECT * FROM vocabulary',
  answers: 'SELECT * FROM answer_options',
};
export function platformDDL(mysql: boolean) {
  return [
    ...Object.entries(platformTables).filter(([name]) => mysql || name !== 'question_words').map(
      ([k, v]) =>
        'CREATE TABLE IF NOT EXISTS ' +
        k +
        ' (' +
        v +
        ')' +
        (mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : ''),
    ),
    ...Object.entries(views).map(
      ([k, v]) =>
        (mysql ? 'CREATE OR REPLACE VIEW ' : 'CREATE VIEW IF NOT EXISTS ') +
        k +
        ' AS ' +
        v,
    ),
    ...[
      "INTO roles(name) VALUES ('user'),('admin')",
      'INTO learning_settings VALUES(1,10,1)',
    ].map((s) => (mysql ? 'INSERT IGNORE ' : 'INSERT OR IGNORE ') + s),
  ];
}
export function installPlatform(db: DatabaseSync) {
  for (const [table, cols] of Object.entries(additions)) {
    const fields = db.prepare('PRAGMA table_info(' + table + ')').all();
    for (const [name, type] of Object.entries(cols))
      if (!fields.some((x) => x.name === name))
        db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + name + ' ' + type);
  }
  for (const sql of platformDDL(false)) db.exec(sql);
  migrateQuestionCards(db);
  db.exec(
    'CREATE INDEX IF NOT EXISTS idx_learning_user_time ON learning_progress(user_id,studied)',
  );
}
export class Platform1798400009000 implements MigrationInterface {
  async up(r: QueryRunner) {
    for (const [table, cols] of Object.entries(additions))
      for (const [name, type] of Object.entries(cols))
        if (!(await r.hasColumn(table, name)))
          await r.query(
            'ALTER TABLE ' + table + ' ADD COLUMN ' + name + ' ' + type,
          );
    for (const sql of platformDDL(true)) await r.query(sql);
    await r.query(
      'ALTER TABLE users ADD CONSTRAINT fk_user_role FOREIGN KEY(role) REFERENCES roles(name)',
    );
    await r.query(
      'CREATE INDEX idx_learning_user_time ON learning_progress(user_id,studied)',
    );
  }
  async down(r: QueryRunner) {
    await r.query('ALTER TABLE users DROP FOREIGN KEY fk_user_role');
    for (const k of Object.keys(views)) await r.query('DROP VIEW ' + k);
    for (const k of Object.keys(platformTables).reverse())
      await r.query('DROP TABLE ' + k);
    for (const [table, cols] of Object.entries(additions))
      for (const name of Object.keys(cols))
        await r.query('ALTER TABLE ' + table + ' DROP COLUMN ' + name);
  }
}


export function migrateQuestionCards(db: DatabaseSync) {
  db.exec('SAVEPOINT question_cards');
  try {
    if (!db.prepare('PRAGMA table_info(questions)').all().some(c => c.name === 'card_id'))
      db.exec('ALTER TABLE questions ADD COLUMN card_id VARCHAR(36) REFERENCES vocabulary(id) ON DELETE SET NULL');
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='question_words'").get()) {
      db.exec('UPDATE questions SET card_id=(SELECT card_id FROM question_words WHERE question_id=questions.id) WHERE card_id IS NULL');
      db.exec('DROP TABLE question_words');
    }
    db.exec('CREATE INDEX IF NOT EXISTS idx_questions_card ON questions(card_id)');
    db.exec('RELEASE question_cards');
  } catch (e) {
    db.exec('ROLLBACK TO question_cards; RELEASE question_cards');
    throw e;
  }
}

export class QuestionCards1798400010000 implements MigrationInterface {
  async up(r: QueryRunner) {
    if (!(await r.hasColumn('questions', 'card_id')))
      await r.query('ALTER TABLE questions ADD COLUMN card_id VARCHAR(36) NULL, ADD CONSTRAINT fk_questions_card FOREIGN KEY (card_id) REFERENCES vocabulary(id) ON DELETE SET NULL');
    if (await r.hasTable('question_words')) {
      await r.query('UPDATE questions q JOIN question_words m ON m.question_id=q.id SET q.card_id=m.card_id WHERE q.card_id IS NULL');
      await r.query('DROP TABLE question_words');
    }
  }
  async down(r: QueryRunner) {
    await r.query('CREATE TABLE question_words (' + platformTables.question_words + ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    await r.query('INSERT INTO question_words SELECT id,card_id FROM questions WHERE card_id IS NOT NULL');
    await r.query('ALTER TABLE questions DROP FOREIGN KEY fk_questions_card, DROP COLUMN card_id');
  }
}
