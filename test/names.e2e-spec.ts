import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
it('reserves normalized names under concurrent registration and distinguishes email conflicts', async () => {
  const app = (
    await Test.createTestingModule({ imports: [AppModule] }).compile()
  ).createNestApplication();
  await app.init();
  try {
    const register = (name: string, id: number) =>
      request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          displayName: name,
          email: id + '@example.test',
          password: 'test-only-pass',
        });
    const results = await Promise.all([
      register('  Minh   Đức ', 1),
      register('MINH ĐỨC'.normalize('NFD'), 2),
    ]);
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    expect(results.find((r) => r.status === 409)?.body.code).toBe(
      'DISPLAY_NAME_TAKEN',
    );
    await register('Minh Duc', 3).expect(201);
    const conflict = await register('Different', 3).expect(409);
    expect(conflict.body.code).toBe('EMAIL_TAKEN');
    const api = request.agent(app.getHttpServer());
    const path = '/api/auth/me';
    await api.patch(path).send({ displayName: 'Guest' }).expect(401);
    await api
      .post('/api/auth/login')
      .send({ email: '3@example.test', password: 'test-only-pass' })
      .expect(200);
    for (const displayName of ['   ', 'a'.repeat(101)]) {
      await api.patch(path).send({ displayName }).expect(400);
    }
    for (const extra of [
      { role: 'admin' },
      { id: 'other' },
      { email: 'other@example.test' },
    ]) {
      await api
        .patch(path)
        .send({ displayName: 'Test', ...extra })
        .expect(400);
    }
    await api.patch(path).send({ displayName: 'minh đức' }).expect(409);
    await api.patch(path).send({ displayName: '  An   Nguyễn  ' }).expect(200);
    const me = await api.get(path).expect(200);
    expect(me.body.user).toMatchObject({
      displayName: 'An Nguyễn',
      role: 'user',
      email: '3@example.test',
    });
    await api.get('/api/admin/users').expect(403);
    await api.post('/api/auth/logout').expect(204);
    await api.patch(path).send({ displayName: 'Guest' }).expect(401);
  } finally {
    await app.close();
  }
}, 15000);
