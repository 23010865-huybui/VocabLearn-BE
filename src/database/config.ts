import { Platform1798400009000, QuestionCards1798400010000 } from './platform';
import {
  ProfileDetails1798400007000,
  ProfileContact1798400008000,
} from './profile-details';
import { DisplayNames1798400006000 } from './display-names';
import { AdminFlags1798400005000 } from './admin-schema';
import { PasswordResets1798400004000 } from './password-resets';
import { AuthSessions1798400003000 } from './auth-sessions';
import { GuestReviews1798400002000 } from './guest-reviews';
import { LearningSchema1798400001000 } from './learning-schema';
import { existsSync, readFileSync } from 'node:fs';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFlashcardProgress1798400000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`CREATE TABLE flashcard_progress (
 word VARCHAR(128) PRIMARY KEY, repetitions INT NOT NULL,
 days INT NOT NULL, ease DOUBLE NOT NULL, due BIGINT NOT NULL
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  }
  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE flashcard_progress');
  }
}

export function databaseImports() {
  const test = process.env.NODE_ENV === 'test';
  if (!test && existsSync('.env')) process.loadEnvFile('.env');
  const config = ConfigModule.forRoot({ ignoreEnvFile: true });
  const driver = test ? 'sqlite' : (process.env.DB_DRIVER ?? 'sqlite');
  if (driver === 'sqlite') return [config];
  if (driver !== 'mysql') throw new Error('DB_DRIVER must be mysql or sqlite');
  const { DB_USER, DB_PASSWORD, DB_HOST, DB_NAME, DB_PORT } = process.env;
  const port = Number(DB_PORT ?? 3306);
  if (
    !DB_USER?.trim() ||
    !DB_PASSWORD ||
    !DB_NAME?.trim() ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw new Error('Check DB_USER, DB_PASSWORD, DB_NAME and DB_PORT in .env');
  return [
    config,
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: DB_HOST ?? '127.0.0.1',
      port,
      username: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      charset: 'utf8mb4',
      extra: process.env.DB_PUBLIC_KEY_PATH
        ? {
            serverPublicKey: readFileSync(
              process.env.DB_PUBLIC_KEY_PATH,
              'utf8',
            ),
          }
        : {},
      synchronize: false,
      retryAttempts: 2,
      migrationsTableName: 'vocablearn_migrations',
      migrations: [
        CreateFlashcardProgress1798400000000,
        LearningSchema1798400001000,
        GuestReviews1798400002000,
        AuthSessions1798400003000,
        PasswordResets1798400004000,
        AdminFlags1798400005000,
        DisplayNames1798400006000,
        ProfileDetails1798400007000,
        ProfileContact1798400008000,
        Platform1798400009000,
        QuestionCards1798400010000,
      ],
      migrationsRun: true,
    }),
  ];
}
