import { DatabaseSync } from 'node:sqlite';
import { migrateQuestionCards } from './platform';

it('preserves old mappings and general questions across upgrades and card deletion', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(`
      PRAGMA foreign_keys=ON;
      CREATE TABLE vocabulary(id TEXT PRIMARY KEY);
      CREATE TABLE questions(id TEXT PRIMARY KEY);
      CREATE TABLE question_words(question_id TEXT PRIMARY KEY, card_id TEXT);
      INSERT INTO vocabulary VALUES('v1');
      INSERT INTO questions VALUES('q1'), ('q2');
      INSERT INTO question_words VALUES('q1','v1');
    `);
    migrateQuestionCards(db);
    migrateQuestionCards(db);
    const rows = db.prepare('SELECT card_id FROM questions ORDER BY id');
    expect(rows.all()).toEqual([{card_id: 'v1'}, {card_id: null}]);
    expect(() => db.exec("UPDATE questions SET card_id='missing'")).toThrow();
    db.exec("DELETE FROM vocabulary WHERE id='v1'");
    expect(rows.all()).toEqual([{card_id: null}, {card_id: null}]);
  } finally {
    db.close();
  }
});
