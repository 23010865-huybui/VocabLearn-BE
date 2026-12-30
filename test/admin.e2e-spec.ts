import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Database } from '../src/database/database.module';
it('enforces roles, revokes locked sessions and manages learning content', async () => {
  const app = (
    await Test.createTestingModule({ imports: [AppModule] }).compile()
  ).createNestApplication();
  await app.init();
  try {
    const server = app.getHttpServer(),
      admin = request.agent(server),
      student = request.agent(server);
    const account = {
      displayName: 'Student',
      email: 'student@example.test',
      password: 'sample-password',
    };
    const { body: user } = await student
      .post('/api/auth/register')
      .send(account)
      .expect(201);
    const { body: owner } = await admin
      .post('/api/auth/register')
      .send({ ...account, displayName: 'Admin', email: 'admin@example.test' })
      .expect(201);
    await app
      .get(Database)
      .run("UPDATE users SET role='admin' WHERE id=?", [owner.id]);
    await request(server).get('/api/admin/overview').expect(401);
    await student.get('/api/admin/users').expect(403);
    await student
      .post('/api/admin/content/topics')
      .send({ name: 'test' })
      .expect(403);
    const list = await admin.get('/api/admin/users?q=student@').expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0]).not.toHaveProperty('password_hash');
    const lock = (id: string, locked: boolean) =>
      admin.post('/api/admin/users/' + id + '/lock').send({ locked });
    await lock(owner.id, true).expect(403);
    await lock(user.id, true).expect(201);
    await student.get('/api/auth/me').expect(401);
    await student.post('/api/auth/login').send(account).expect(401);
    await lock(user.id, false).expect(201);
    await student.post('/api/auth/refresh').expect(401);
    await student.post('/api/auth/login').send(account).expect(200);
    const save = (path: string, data: object) =>
      admin.post('/api/admin/content/' + path).send(data);
    const topic = await save('topics', { name: 'Travel' }).expect(201);
    await save('topics', { name: 'Travel' }).expect(409);
    const word = await save('vocabulary', {
      word: 'train',
      meaning: 'tàu',
      part_of_speech: 'noun',
      example: 'A train',
      cefr: 'A1',
    }).expect(201);
    const lesson = {
      topic_id: topic.body.id,
      title: 'Travel',
      cards: [word.body.id],
    };
    const l = await save('lessons', lesson).expect(201);
    await save('lessons', { ...lesson, id: l.body.id, title: 'Rail' }).expect(
      201,
    );
    const q = {
      lesson_id: l.body.id,
      prompt: 'Train?',
      choices: ['tàu', 'xe'],
      correct: 0,
    };
    await save('questions', { ...q, correct: 2 }).expect(400);
    const question = await save('questions', q).expect(201);
    await save('questions', { ...q, id: question.body.id, correct: 1 }).expect(
      201,
    );
    await save('questions/' + question.body.id + '/visibility', {
      hidden: true,
    }).expect(201);
    const result = await admin.get('/api/admin/content').expect(200);
    expect(result.body.questions[0]).toMatchObject({ hidden: 1, correct: 1 });
    expect(result.body.lessons[0].cards).toEqual(lesson.cards);
    expect((await admin.get('/api/admin/overview')).body).toMatchObject({
      accounts: 2,
      topics: 1,
      words: 1,
      lessons: 1,
      questions: 1,
      completed: 0,
    });
  } finally {
    await app.close();
  }
}, 20000);
