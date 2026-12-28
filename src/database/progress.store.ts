import { schemaSql } from './learning-schema';
import {
  Injectable,
  Optional,
  ConflictException,
  type OnModuleDestroy,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DatabaseSync } from 'node:sqlite';
import type { Progress } from '../modules/reviews/schedule';
import { guestTable } from './guest-reviews';

type RecordRow = Progress & { word: string };
@Injectable()
export class ProgressStore implements OnModuleDestroy {
  private local?: DatabaseSync;
  constructor(@Optional() private readonly mysql?: DataSource) {
    if (mysql) return;
    if (process.env.DB_DRIVER === 'mysql' && process.env.NODE_ENV !== 'test')
      throw new Error('Missing MySQL connection');
    this.local = new DatabaseSync(
      process.env.NODE_ENV === 'test' ? ':memory:' : 'vocab.sqlite',
    );
    this.local.exec(
      'BEGIN;' + schemaSql(false).join(';') + ';' + guestTable + ';COMMIT;',
    );
  }
  onModuleDestroy() {
    this.local?.close();
  }
  async all(learner: string): Promise<RecordRow[]> {
    const sql =
      'SELECT word,memory_level,due,retry_at,revision FROM guest_reviews WHERE learner=?';
    const rows = this.mysql
      ? await this.mysql.query<Record<string, unknown>[]>(sql, [learner])
      : this.local!.prepare(sql).all(learner);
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
    try {
      const changes = this.mysql
        ? (await this.mysql.query<{ affectedRows: number }>(sql, values))
            .affectedRows
        : this.local!.prepare(sql).run(...values).changes;
      if (!changes) throw new ConflictException();
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === 'ER_DUP_ENTRY' ||
          ('errcode' in error && error.errcode === 1555))
      )
        throw new ConflictException();
      throw error;
    }
  }
}
