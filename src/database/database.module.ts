import { sessionTable } from './auth-sessions';
import { schemaSql } from './learning-schema';
import {
  Injectable,
  Optional,
  Module,
  ConflictException,
  type OnModuleDestroy,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DatabaseSync } from 'node:sqlite';

import { guestTable } from './guest-reviews';

@Injectable()
export class Database implements OnModuleDestroy {
  private local?: DatabaseSync;
  constructor(@Optional() private readonly mysql?: DataSource) {
    if (mysql) return;
    if (process.env.DB_DRIVER === 'mysql' && process.env.NODE_ENV !== 'test')
      throw new Error('Missing MySQL connection');
    this.local = new DatabaseSync(
      process.env.NODE_ENV === 'test' ? ':memory:' : 'vocab.sqlite',
    );
    this.local.exec(
      'BEGIN;' +
        schemaSql(false).join(';') +
        ';' +
        guestTable +
        ';' +
        sessionTable.replace('CREATE TABLE', 'CREATE TABLE IF NOT EXISTS') +
        ';COMMIT;',
    );
  }
  onModuleDestroy() {
    this.local?.close();
  }
  async rows(
    sql: string,
    values: (string | number)[] = [],
  ): Promise<Record<string, unknown>[]> {
    return this.mysql
      ? this.mysql.query(sql, values)
      : this.local!.prepare(sql).all(...values);
  }
  async run(sql: string, values: (string | number)[]) {
    try {
      return this.mysql
        ? (await this.mysql.query<{ affectedRows: number }>(sql, values))
            .affectedRows
        : Number(this.local!.prepare(sql).run(...values).changes);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        (('code' in error && error.code === 'ER_DUP_ENTRY') ||
          ('errcode' in error &&
            (error.errcode === 1555 || error.errcode === 2067)))
      )
        throw new ConflictException();
      throw error;
    }
  }
}
@Module({ providers: [Database], exports: [Database] })
export class DatabaseModule {}
