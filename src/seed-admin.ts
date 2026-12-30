import { nameKey } from './database/display-names';
import { NestFactory } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import { AppModule } from './app.module';
import { Database } from './database/database.module';
import { existsSync } from 'node:fs';
async function seed() {
  if (existsSync('.env.admin')) process.loadEnvFile('.env.admin');
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pass = process.env.ADMIN_PASSWORD;
  if (
    !email ||
    !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
    email.length > 254 ||
    !pass ||
    pass.trim().length < 12 ||
    Buffer.byteLength(pass) > 72
  )
    throw Error('Check ADMIN_EMAIL and ADMIN_PASSWORD');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const db = app.get(Database);
    const [existing] = await db.rows('SELECT role FROM users WHERE email=?', [
      email,
    ]);
    if (existing) {
      if (existing.role !== 'admin')
        throw Error('Email already used by learner');
      console.log('Admin exists, unchanged');
      return;
    }
    await db.run(
      "INSERT INTO users(id,email,display_name,display_name_key,password_hash,role,created_at) VALUES(?,?,?,?,?,'admin',?)",
      [
        randomUUID(),
        email,
        'Quản trị viên',
        nameKey('Quản trị viên'),
        await hash(pass, 12),
        Date.now(),
      ],
    );
    console.log('Admin created');
  } finally {
    await app.close();
  }
}
void seed();
