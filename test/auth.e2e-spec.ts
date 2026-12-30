import { Test } from '@nestjs/testing';
import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { compare } from 'bcryptjs';
import { AppModule } from '../src/app.module';
import { Database } from '../src/database/database.module';
let app: INestApplication;
const account = {
  email: 'student@example.test',
  displayName: 'Học viên',
  password: 'test-only-password',
};
beforeAll(async () => {
  const ref = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = ref.createNestApplication();
  await app.init();
});
afterAll(async () => {
  await app.close();
});
it('rejects invalid input and self-assigned roles', async () => {
  const api = request(app.getHttpServer());
  for (const change of [
    { email: 'wrong' },
    { password: 'short' },
    { role: 'admin' },
  ])
    await api
      .post('/api/auth/register')
      .send({ ...account, ...change })
      .expect(400);
});
it('normalizes email, hashes passwords and rejects duplicates and bad passwords', async () => {
  const api = request(app.getHttpServer());
  const result = await api
    .post('/api/auth/register')
    .send({ ...account, email: ' STUDENT@example.test ' })
    .expect(201);
  expect(result.body).toMatchObject({ email: account.email, role: 'user' });
  expect(result.body).not.toHaveProperty('password_hash');
  const [saved] = await app
    .get(Database)
    .rows('SELECT password_hash FROM users WHERE email=?', [account.email]);
  expect(saved.password_hash).not.toEqual(account.password);
  expect(await compare(account.password, String(saved.password_hash))).toBe(true);
  await api.post('/api/auth/register').send(account).expect(409);
  await api
    .post('/api/auth/login')
    .send({ ...account, password: 'incorrect' })
    .expect(401);
});
it('renews access and revokes both cookies on logout', async () => {
  const server = app.getHttpServer();
  const api = request.agent(server);
  const result = await api
    .post('/api/auth/register')
    .send({ ...account, displayName: 'session', email: 'session@example.test' })
    .expect(201);
  const cookies = (result.headers['set-cookie'] as unknown as string[]).map(
    (c) => c.split(';')[0],
  );
  const refresh = cookies.find((c) => c.startsWith('vl_refresh='))!;
  await request(server)
    .post('/api/auth/refresh')
    .set('Cookie', refresh)
    .expect(200);
  await api.post('/api/auth/logout').expect(204);
  await request(server)
    .get('/api/auth/me')
    .set('Cookie', cookies.join('; '))
    .expect(401);
  await request(server)
    .post('/api/auth/refresh')
    .set('Cookie', refresh)
    .expect(401);
});
it('checks administrator privileges against the database', async () => {
  const api = request.agent(app.getHttpServer());
  const path = '/api/auth/admin/summary';
  await api.get(path).expect(401);
  const email = 'staff@example.test';
  await api
    .post('/api/auth/register')
    .send({ ...account, displayName: 'Manager', email })
    .expect(201);
  await api.get(path).expect(403);
  await app
    .get(Database)
    .run("UPDATE users SET role='admin' WHERE email=?", [email]);
  await api.get(path).expect(200);
});
it('separates guest and account progress on one device and restores it on another', async () => {
  const server = app.getHttpServer();
  const api = request.agent(server);
  const first = async () =>
    (await api.get('/api/cards').expect(200)).body[0].word;
  expect(await first()).toBe('commute');
  const login = {
    ...account,
    displayName: 'learning',
    email: 'learning@example.test',
  };
  await api.post('/api/auth/register').send(login).expect(201);
  await api
    .post('/api/cards/commute')
    .send({ correct: true, revision: 0 })
    .expect(201);
  await api.post('/api/auth/logout').expect(204);
  expect(await first()).toBe('commute');
  await api
    .post('/api/auth/register')
    .send({ ...account, displayName: 'other', email: 'other@example.test' })
    .expect(201);
  expect(await first()).toBe('commute');
  const other = request.agent(server);
  await other.post('/api/auth/login').send(login).expect(200);
  expect((await other.get('/api/cards')).body[0].word).toBe('errand');
});
