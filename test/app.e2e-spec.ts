import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
it('saves a review and rejects invalid or repeated ratings', async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  try {
    const api = request.agent(app.getHttpServer());
    const url = '/api/cards';
    const first = await api.get(url).expect(200);
    const post = (word: string, correct: boolean, revision = 0) =>
      api.post(url + '/' + word).send({ correct, revision });
    await api
      .post(url + '/commute')
      .send({ correct: 1 })
      .expect(400);
    const miss = await post('commute', false).expect(201);
    const due = miss.body.at(-1).due;
    await post('commute', false).expect(409);
    for (const card of first.body.slice(1))
      await post(card.word, true).expect(201);
    const resumed = await api.get(url).expect(200);
    expect(resumed.body[0]).toMatchObject({
      word: 'commute',
      retry: true,
      level: 0,
    });
    await post('commute', false, 1).expect(201);
    await post('commute', true, 1).expect(409);
    const final = await post('commute', true, 2).expect(201);
    expect(
      final.body.find((c: { word: string }) => c.word === 'commute'),
    ).toMatchObject({ level: 0, due, ready: false });
    const other = await request(app.getHttpServer()).get(url).expect(200);
    expect(other.body[0].revision).toBe(0);
  } finally {
    await app.close();
  }
});
it('TC-BE08 accepts only one of two concurrent reviews', async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  try {
    const api = request.agent(app.getHttpServer());
    const { body } = await api.get('/api/cards').expect(200);
    const send = () =>
      api
        .post('/api/cards/' + body[0].word)
        .send({ correct: true, revision: 0 });
    const results = await Promise.all([send(), send()]);
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    const deck = await api.get('/api/cards').expect(200);
    expect(
      deck.body.find((c: { word: string }) => c.word === body[0].word),
    ).toMatchObject({ revision: 1, level: 1 });
  } finally {
    await app.close();
  }
});
