import { DatabaseSync } from 'node:sqlite';
import { installDisplayNames, nameKey } from './display-names';
it('reserves a shared legacy name without changing accounts', () => {
  const d = new DatabaseSync(':memory:');
  try {
    d.exec(
      "CREATE TABLE users(id TEXT,display_name TEXT,created_at INT); INSERT INTO users VALUES ('a','Mai Anh',1),('b','MAI  ANH',2)",
    );
    installDisplayNames(d);
    installDisplayNames(d);
    expect(
      d
        .prepare('SELECT display_name FROM users ORDER BY created_at')
        .all()
        .map((r) => r.display_name),
    ).toEqual(['Mai Anh', 'MAI  ANH']);
    expect(() =>
      d
        .prepare("INSERT INTO users VALUES ('c','mai anh',3,?)")
        .run(nameKey('mai anh')),
    ).toThrow(/UNIQUE/);
  } finally {
    d.close();
  }
});
