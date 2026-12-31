import { installPlatform } from './platform';
import { installProfileDetails } from './profile-details';
import { installDisplayNames } from './display-names';
import { flags } from './admin-schema';
import { resetTable } from './password-resets';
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
        ';' +
        resetTable +
        ';COMMIT;',
    );
    installDisplayNames(this.local);
    installProfileDetails(this.local);
    installPlatform(this.local);
    for (const [table, field] of Object.entries(flags)) {
      if (
        !this.local
          .prepare(`PRAGMA table_info(${table})`)
          .all()
          .some((c) => c.name === field)
      )
        this.local.exec(
          `ALTER TABLE ${table} ADD COLUMN ${field} INT NOT NULL DEFAULT 0`,
        );
    }
  }
  async batch(commands: [string, (string | number)[]][]) {
    if (this.mysql)
      return this.mysql.transaction(async (manager) => {
        for (const [sql, args] of commands) await manager.query(sql, args);
      });
    const local = this.local!;
    local.exec('BEGIN IMMEDIATE');
    try {
      for (const [sql, args] of commands) local.prepare(sql).run(...args);
      local.exec('COMMIT');
    } catch (error) {
      local.exec('ROLLBACK');
      throw error;
    }
  }
  async saveReset(userId: string, tokenHash: string, expires: number) {
    const suffix = this.mysql
      ? ' ON DUPLICATE KEY UPDATE token_hash=?, expires_at=?'
      : ' ON CONFLICT(user_id) DO UPDATE SET token_hash=?, expires_at=?';
    await this.run(
      'INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES(?,?,?)' +
        suffix,
      [userId, tokenHash, expires, tokenHash, expires],
    );
  }

  async consumeReset(userId: string, tokenHash: string, passwordHash: string) {
    const consume =
      'DELETE FROM password_resets WHERE user_id=? AND token_hash=? AND expires_at>?';
    const update = 'UPDATE users SET password_hash=? WHERE id=?';
    const revoke = 'DELETE FROM auth_sessions WHERE user_id=?';
    if (this.mysql)
      return this.mysql.transaction(async (manager) => {
        const result: { affectedRows: number } = await manager.query(consume, [
          userId,
          tokenHash,
          Date.now(),
        ]);
        if (!result.affectedRows) return false;
        await manager.query(update, [passwordHash, userId]);
        await manager.query(revoke, [userId]);
        return true;
      });
    const local = this.local!;
    local.exec('BEGIN IMMEDIATE');
    try {
      const used = local
        .prepare(consume)
        .run(userId, tokenHash, Date.now()).changes;
      if (used) {
        local.prepare(update).run(passwordHash, userId);
        local.prepare(revoke).run(userId);
      }
      local.exec('COMMIT');
      return Boolean(used);
    } catch (error) {
      local.exec('ROLLBACK');
      throw error;
    }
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
  async run(sql: string, values: (string | number | null)[]) {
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
