import { DatabaseSync } from 'node:sqlite';
import { schemaSql } from './learning-schema';
it('isolates due dates by learner and meaning across restarts', () => {
  const db = new DatabaseSync(':memory:');
  try {
    const schema = schemaSql(false).join(';');
    db.exec(schema);
    db.exec(`INSERT INTO users(id,email,password_hash,display_name,created_at) VALUES ('u','u@example.test','fixture','U',1),('v','v@example.test','fixture','V',1);
 INSERT INTO vocabulary(id,word,part_of_speech,meaning,example,cefr) VALUES ('a','bank','noun','ngân hàng','At the bank','A2'),('b','bank','noun','bờ sông','On the river bank','B1');
 INSERT INTO review_progress(user_id,card_id,due) VALUES ('u','a',10),('v','a',20),('u','b',30)`);
    db.exec(schema);
    expect(
      db
        .prepare(
          'SELECT card_id FROM review_progress WHERE user_id=? AND due<=?',
        )
        .all('u', 20),
    ).toEqual([{ card_id: 'a' }]);
    expect(() =>
      db.exec(
        "INSERT INTO review_progress(user_id,card_id,due) VALUES ('u','a',0)",
      ),
    ).toThrow(/UNIQUE/);
    expect(() =>
      db.exec(
        "INSERT INTO review_progress(user_id,card_id,due) VALUES ('unknown','a',0)",
      ),
    ).toThrow(/FOREIGN KEY/);
  } finally {
    db.close();
  }
});
it('rejects an option from another question', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(schemaSql(false).join(';'));
    db.exec(`INSERT INTO topics VALUES ('t','Daily');
 INSERT INTO lessons VALUES ('l','t','Shopping');
 INSERT INTO quizzes VALUES ('q','l','Quiz');
 INSERT INTO questions VALUES ('x','q','First'),('y','q','Second');
 INSERT INTO answer_options VALUES ('x',1,'A'),('y',2,'B');
 INSERT INTO answer_keys VALUES ('x',1)`);
    expect(() => db.exec("INSERT INTO answer_keys VALUES ('y',1)")).toThrow(
      /FOREIGN KEY/,
    );
  } finally {
    db.close();
  }
});
