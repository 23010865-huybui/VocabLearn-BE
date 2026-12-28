import { Database } from './database.module';
import { Injectable, ConflictException } from '@nestjs/common';
import type { Progress } from '../modules/reviews/schedule';
type RecordRow = Progress & { word: string };
@Injectable()
export class ProgressStore {
  constructor(private readonly db: Database) {}
  async all(learner: string): Promise<RecordRow[]> {
    const sql =
      'SELECT word,memory_level,due,retry_at,revision FROM guest_reviews WHERE learner=?';
    const rows = await this.db.rows(sql, [learner]);
    return rows.map((r) => ({
      word: String(r.word),
      level: Number(r.memory_level),
      due: Number(r.due),
      retryAt: Number(r.retry_at),
      revision: Number(r.revision),
    }));
  }
  async save(learner: string, row: RecordRow) {
    const values = [
      row.level,
      row.due,
      row.retryAt,
      row.revision,
      learner,
      row.word,
    ];
    const sql =
      row.revision === 1
        ? 'INSERT INTO guest_reviews (memory_level,due,retry_at,revision,learner,word) VALUES(?,?,?,?,?,?)'
        : 'UPDATE guest_reviews SET memory_level=?,due=?,retry_at=?,revision=? WHERE learner=? AND word=? AND revision=?';
    if (row.revision !== 1) values.push(row.revision - 1);
    if (!(await this.db.run(sql, values))) throw new ConflictException();
  }
}
