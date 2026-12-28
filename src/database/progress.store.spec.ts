import { Database } from './database.module';
import { ProgressStore } from './progress.store';
import { ConflictException } from '@nestjs/common';
it('isolates learners and rejects stale updates', async () => {
  const db = new Database();
  const store = new ProgressStore(db);
  const row = { word: 'habit', level: 1, revision: 1, retryAt: 0, due: 123 };
  try {
    await store.save('a', row);
    expect(await store.all('b')).toEqual([]);
    await expect(store.save('a', row)).rejects.toBeInstanceOf(
      ConflictException,
    );
    const update = { ...row, revision: 2, due: 456 };
    await store.save('a', update);
    await expect(store.save('a', update)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(await store.all('a')).toEqual([update]);
  } finally {
    db.onModuleDestroy();
  }
});
