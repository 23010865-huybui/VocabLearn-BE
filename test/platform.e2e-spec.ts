import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Database } from '../src/database/database.module';
import { seedCatalog } from '../src/database/catalog';
it('seed, 5 modes, permissions, scoped collections, grading, achievements and moderation', async () => {
  const app = (
    await Test.createTestingModule({ imports: [AppModule] }).compile()
  ).createNestApplication();
  await app.init();
  try {
    const db = app.get(Database);
    await seedCatalog(db);
    await seedCatalog(db);
    const url = app.getHttpServer(),
      a = request.agent(url),
      b = request.agent(url),
      admin = request.agent(url);
    const pass = 'example-test-password';
    for (const [name, client] of [
      ['User A', a],
      ['User B', b],
      ['Owner', admin],
    ] as const) {
      const u = await client
        .post('/api/auth/register')
        .send({
          email: name.replace(' ', '') + '@example.test',
          password: pass,
          displayName: name,
        })
        .expect(201);
      if (client === admin)
        await db.run("UPDATE users SET role='admin' WHERE id=?", [u.body.id]);
    }
    await request(url).get('/api/learn').expect(401);
    await a.get('/api/manage').expect(403);
    await a.post('/api/manage/users').send({ role: 'admin' }).expect(403);
    const initial = (await a.get('/api/learn').expect(200)).body;
    expect(initial.words).toHaveLength(100);
    expect(initial.topics).toHaveLength(10);
    const card = initial.words[0].id;
    await a
      .post('/api/learn/rate')
      .send({ card, quality: 2, duration: 20 })
      .expect(201);
    await a
      .post('/api/learn/rate')
      .send({ card, quality: 8, duration: 10 })
      .expect(400);
    await a
      .post('/api/learn/goals')
      .send({ target: 5, level: 'B1', nickname: 'Sky' })
      .expect(201);
    await a
      .post('/api/learn/favorite')
      .send({ card, save: true, note: 'private' })
      .expect(201);
    await a.post('/api/learn/sets').send({ name: 'Test' }).expect(201);
    const home = (await a.get('/api/learn')).body;
    expect(home.reviews[0].due).toBeGreaterThan(Date.now());
    expect(home.xp).toBe(10);
    expect(home.earned).toHaveLength(1);
    const data = { set_id: home.sets[0].id, word: 'shoe', meaning: 'giày' };
    await b.post('/api/learn/personal').send(data).expect(400);
    await a.post('/api/learn/personal').send(data).expect(201);
    const other = (await b.get('/api/learn')).body;
    expect(other.favorites).toHaveLength(0);
    expect(other.reviews).toHaveLength(0);
    expect(Object.keys(other.board[0]).sort()).toEqual(['nickname', 'xp']);
    const lesson = initial.words[0].lesson_id;
    const quiz = (
      await admin
        .post('/api/manage/quizzes')
        .send({
          title: 'Exam',
          difficulty: 'B1',
          lesson_id: lesson,
          amount: 2,
          seconds: 90,
        })
        .expect(201)
    ).body.id;
    const foreign = initial.words.find((w: {lesson_id: string; id: string}) => w.lesson_id !== lesson &&
      !initial.words.some((x: {lesson_id: string; id: string}) => x.lesson_id === lesson && x.id === w.id));
    expect(foreign).toBeDefined();
    await admin.post('/api/manage/questions').send({
      quiz_id: quiz, card_id: foreign.id, prompt: 'Wrong lesson', choices: ['yes','no'], correct: 1, explanation: 'yes',
    }).expect(400);
    await admin
      .post('/api/manage/questions')
      .send({
        quiz_id: quiz,
        card_id: card,
        prompt: 'Test',
        choices: ['yes', 'no'],
        correct: 1,
        explanation: 'yes',
      })
      .expect(201);
    expect(await db.rows('SELECT card_id FROM questions WHERE quiz_id=?', [quiz])).toEqual([{card_id:card}]);
    expect((await db.rows("SELECT COUNT(*) AS n FROM questions WHERE id LIKE 'q-%' AND card_id IS NOT NULL"))[0].n).toBe(100);
    for (const mode of [
      'meaning',
      'reverse',
      'fill',
      'listen',
      'match',
      'custom',
    ]) {
      const run = (
        await a
          .post('/api/learn/start')
          .send({ lesson, mode, quiz: mode === 'custom' ? quiz : '' })
          .expect(201)
      ).body;
      expect(run.tasks[0]).not.toHaveProperty('solution');
      const answers = run.tasks.map(() =>
        mode === 'custom' ? 'yes' : 'wrong',
      );
      await b
        .post('/api/learn/submit')
        .send({ id: run.id, answers })
        .expect(400);
      const result = (
        await a
          .post('/api/learn/submit')
          .send({ id: run.id, answers })
          .expect(201)
      ).body;
      expect(result.score).toBe(mode === 'custom' ? 1 : 0);
      await a
        .post('/api/learn/submit')
        .send({ id: run.id, answers })
        .expect(409);
      await b.get('/api/learn/results/' + run.id).expect(400);
      await admin.get('/api/manage/results/' + run.id).expect(200);
    }
    await a
      .post('/api/learn/feedback')
      .send({ category: 'Lỗi', content: 'Please check' })
      .expect(201);
    const panel = (await admin.get('/api/manage').expect(200)).body;
    expect(panel.history).toHaveLength(6);
    // Both answers count, but only the linked question may schedule a review.
    await admin.post('/api/manage/questions').send({
      quiz_id: quiz,
      prompt: 'General question',
      choices: ['yes', 'no'],
      correct: 1,
      explanation: 'yes',
    }).expect(201);
    const mixed = (await b.post('/api/learn/start')
      .send({ lesson, mode: 'custom', quiz }).expect(201)).body;
    expect(mixed.tasks).toHaveLength(2);
    const graded = (await b.post('/api/learn/submit')
      .send({ id: mixed.id, answers: ['yes', 'yes'] }).expect(201)).body;
    expect(graded.score).toBe(2);
    const reviews = (await b.get('/api/learn').expect(200)).body.reviews;
    expect(reviews).toEqual([expect.objectContaining({ card_id: card })]);
    expect(panel.users[0]).not.toHaveProperty('password_hash');
    await admin
      .post('/api/manage/feedbacks')
      .send({ id: panel.feedbacks[0].id, reply: 'OK', status: 2 })
      .expect(201);
    await admin
      .post('/api/manage/notifications')
      .send({ title: 'New', content: 'Topic' })
      .expect(201);
    const view = (await a.get('/api/learn')).body;
    expect(view.feedback[0].reply).toBe('OK');
    expect(view.notices[0].title).toBe('New');
    await a
      .post('/api/auth/change-password')
      .send({ current: 'bad', password: 'different-password' })
      .expect(400);
    await a
      .post('/api/auth/change-password')
      .send({ current: pass, password: 'different-password' })
      .expect(204);
    await a.get('/api/learn').expect(401);
  } finally {
    await app.close();
  }
}, 45000);
