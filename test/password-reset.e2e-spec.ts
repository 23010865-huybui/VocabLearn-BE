import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Database } from '../src/database/database.module';
import * as mail from '../src/modules/auth/reset-mail';

it('keeps requests private, rejects expired and reused links, revokes sessions', async () => {
  const send = jest.fn(async (_email: string, _token: string) => {});
  jest.spyOn(mail, 'resetDelivery').mockReturnValue(send);
  const app = (
    await Test.createTestingModule({ imports: [AppModule] }).compile()
  ).createNestApplication();
  await app.init();
  try {
    const api = request(app.getHttpServer());
    const user = request.agent(app.getHttpServer());
    const email = 'reset@example.test',
      password = 'previous-password';
    await user
      .post('/api/auth/register')
      .send({ email, password, displayName: 'Test' })
      .expect(201);
    const forgot = (email: string) =>
      api.post('/api/auth/forgot-password').send({ email }).expect(202);
    const unknown = await forgot('unknown@example.test');
    expect(send).not.toHaveBeenCalled();
    expect((await forgot(email)).body).toEqual(unknown.body);
    const old = send.mock.calls[0][1];
    const db = app.get(Database);
    expect(
      (await db.rows('SELECT token_hash FROM password_resets'))[0].token_hash,
    ).not.toBe(old);
    await db.run('UPDATE password_resets SET expires_at=?', [0]);
    const next = 'replacement-password';
    const reset = (token: string, pass = next) =>
      api.post('/api/auth/reset-password').send({ token, password: pass });
    await reset(old).expect(400);
    await forgot(email);
    const token = send.mock.calls[1][1];
    await reset(token, 'short').expect(400);
    const results = await Promise.all([reset(token), reset(token)]);
    expect(results.map((r) => r.status).sort()).toEqual([204, 400]);
    await reset(token).expect(400);
    await user.post('/api/auth/refresh').expect(401);
    await user.get('/api/auth/me').expect(401);
    await api.post('/api/auth/login').send({ email, password }).expect(401);
    await api
      .post('/api/auth/login')
      .send({ email, password: next })
      .expect(200);
  } finally {
    await app.close();
    jest.restoreAllMocks();
  }
}, 20000);
