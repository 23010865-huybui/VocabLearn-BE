import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  Header,
  Injectable,
  type CanActivate,
  type ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { Database } from '../../database/database.module';
import { AuthService } from './auth.service';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const user = await this.auth.current(
      context.switchToHttp().getRequest<Request>().headers.cookie,
    );
    if (!user) throw new UnauthorizedException();
    if (user.role !== 'admin') throw new ForbiddenException();
    return true;
  }
}
function field(value: unknown, max = 500) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    throw new BadRequestException();
  return value.trim();
}
function tableFor(kind: string) {
  if (!['topics', 'vocabulary', 'lessons', 'questions'].includes(kind))
    throw new BadRequestException();
  return kind;
}
@Controller('api/admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly db: Database) {}
  @Header('Cache-Control', 'no-store')
  @Get('overview')
  async overview() {
    const [stats] = await this.db
      .rows(`SELECT (SELECT COUNT(*) FROM users) AS accounts,
 (SELECT COUNT(*) FROM vocabulary) AS words,(SELECT COUNT(*) FROM lessons) AS lessons,
 (SELECT COUNT(*) FROM study_sessions WHERE finished_at IS NOT NULL) AS completed,
 (SELECT COUNT(*) FROM questions) AS questions,(SELECT COUNT(*) FROM topics) AS topics`);
    return stats;
  }
  @Header('Cache-Control', 'no-store')
  @Get('users')
  async users(
    @Query('q') q = '',
    @Query('page') page = '1',
    @Query('status') status = '',
  ) {
    const n = Number(page);
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > 1000000 ||
      typeof q !== 'string' ||
      q.length > 254 ||
      !['', '0', '1'].includes(status)
    )
      throw new BadRequestException();
    const filter =
      ' FROM users WHERE (email LIKE ? OR display_name LIKE ?)' +
      (status ? ' AND locked=?' : '');
    const values = [
      '%' + q.trim() + '%',
      '%' + q.trim() + '%',
      ...(status ? [status] : []),
    ];
    const [count] = await this.db.rows(
      'SELECT COUNT(*) AS total' + filter,
      values,
    );
    const items = await this.db.rows(
      'SELECT id,email,display_name,role,created_at,locked' +
        filter +
        ' ORDER BY created_at DESC,id DESC LIMIT 5 OFFSET ' +
        String((n - 1) * 5),
      values,
    );
    return { items, total: Number(count.total) };
  }
  @Post('users/:id/lock')
  async lock(@Param('id') id: string, @Body('locked') locked: unknown) {
    if (typeof locked !== 'boolean') throw new BadRequestException();
    const [row] = await this.db.rows(
      "SELECT id FROM users WHERE role='user' AND id=?",
      [id],
    );
    if (!row) throw new ForbiddenException();
    const commands: [string, (string | number)[]][] = [
      [
        "UPDATE users SET locked=? WHERE id=? AND role='user'",
        [Number(locked), id],
      ],
    ];
    if (locked)
      commands.push(['DELETE FROM auth_sessions WHERE user_id=?', [id]]);
    await this.db.batch(commands);
    return { locked };
  }
  @Header('Cache-Control', 'no-store')
  @Get('content')
  async content() {
    const topics = await this.db.rows(
      'SELECT id,name,hidden FROM topics ORDER BY name',
    );
    const vocabulary = await this.db.rows(
      'SELECT id,word,meaning,example,part_of_speech,cefr,hidden FROM vocabulary ORDER BY word',
    );
    const lessons = await this.db.rows(
      'SELECT id,title,topic_id,hidden FROM lessons ORDER BY title',
    );
    const cards = await this.db.rows(
      'SELECT lesson_id,card_id FROM lesson_cards ORDER BY position_no',
    );
    const questions = await this.db.rows(
      'SELECT q.id,q.prompt,q.card_id,q.hidden,z.lesson_id FROM questions q JOIN quizzes z ON z.id=q.quiz_id ORDER BY q.prompt',
    );
    const options = await this.db.rows(
      'SELECT a.question_id,a.content,a.option_no,k.option_no AS correct_no FROM answer_options a LEFT JOIN answer_keys k ON k.question_id=a.question_id ORDER BY a.option_no',
    );
    return {
      topics,
      vocabulary,
      lessons: lessons.map((l) => ({
        ...l,
        cards: cards.filter((c) => c.lesson_id === l.id).map((c) => c.card_id),
      })),
      questions: questions.map((q) => {
        const choices = options.filter((o) => o.question_id === q.id);
        return {
          ...q,
          choices: choices.map((o) => o.content),
          correct: choices.findIndex((o) => o.option_no === o.correct_no),
        };
      }),
    };
  }
  @Post('content/:kind/:id/visibility')
  async hide(
    @Param('kind') kind: string,
    @Param('id') id: string,
    @Body('hidden') hidden: unknown,
  ) {
    if (typeof hidden !== 'boolean') throw new BadRequestException();
    const table = tableFor(kind);
    if (
      !(await this.db.rows('SELECT id FROM ' + table + ' WHERE id=?', [id]))
        .length
    )
      throw new NotFoundException();
    await this.db.run('UPDATE ' + table + ' SET hidden=? WHERE id=?', [
      Number(hidden),
      id,
    ]);
    return { hidden };
  }
  @Post('content/:kind')
  async save(
    @Param('kind') kind: string,
    @Body() body: Record<string, unknown>,
  ) {
    const table = tableFor(kind);
    const edit = body?.id !== undefined;
    const id = edit ? field(body.id, 36) : randomUUID();
    if (
      edit &&
      !(await this.db.rows('SELECT id FROM ' + table + ' WHERE id=?', [id]))
        .length
    )
      throw new NotFoundException();
    if (kind === 'topics') {
      const name = field(body?.name, 100);
      await this.db.run(
        edit
          ? 'UPDATE topics SET name=? WHERE id=?'
          : 'INSERT INTO topics(name,id) VALUES(?,?)',
        [name, id],
      );
    } else if (kind === 'vocabulary') {
      const fields = [
        field(body?.word, 128),
        field(body?.meaning, 512),
        field(body?.part_of_speech, 32),
        field(body?.cefr, 2),
        field(body?.example, 2000),
      ];
      if (!/^(A1|A2|B1|B2|C1|C2)$/.test(fields[3]))
        throw new BadRequestException();
      if (
        (
          await this.db.rows(
            'SELECT id FROM vocabulary WHERE LOWER(word)=LOWER(?) AND LOWER(meaning)=LOWER(?) AND id<>?',
            [fields[0], fields[1], id],
          )
        ).length
      )
        throw new ConflictException();
      await this.db.run(
        edit
          ? 'UPDATE vocabulary SET word=?,meaning=?,part_of_speech=?,cefr=?,example=? WHERE id=?'
          : 'INSERT INTO vocabulary(word,meaning,part_of_speech,cefr,example,id) VALUES(?,?,?,?,?,?)',
        [...fields, id],
      );
    } else if (kind === 'lessons') {
      const title = field(body?.title, 200),
        topic = field(body.topic_id, 36);
      if (
        !(
          await this.db.rows('SELECT id FROM topics WHERE id=? AND hidden=0', [
            topic,
          ])
        ).length
      )
        throw new BadRequestException();
      if (
        !Array.isArray(body.cards) ||
        !body.cards.length ||
        body.cards.length > 200
      )
        throw new BadRequestException();
      const cards = body.cards.map((c) => field(c, 36));
      if (
        (
          await this.db.rows(
            'SELECT id FROM vocabulary WHERE hidden=0 AND id IN (' +
              cards.map(() => '?').join(',') +
              ')',
            cards,
          )
        ).length !== cards.length
      )
        throw new BadRequestException();
      if (
        (
          await this.db.rows(
            'SELECT id FROM lessons WHERE topic_id=? AND title=? AND id<>?',
            [topic, title, id],
          )
        ).length
      )
        throw new ConflictException();
      const commands: [string, (string | number)[]][] = [
        [
          edit
            ? 'UPDATE lessons SET title=?,topic_id=? WHERE id=?'
            : 'INSERT INTO lessons(title,topic_id,id) VALUES(?,?,?)',
          [title, topic, id],
        ],
      ];
      if (edit) {
        const used = await this.db.rows(
          'SELECT card_id FROM review_events WHERE lesson_id=?',
          [id],
        );
        if (used.some((row) => !cards.includes(String(row.card_id))))
          throw new ConflictException();
        commands.push([
          'UPDATE lesson_cards SET position_no=-position_no WHERE lesson_id=?',
          [id],
        ]);
        const old = await this.db.rows(
          'SELECT card_id FROM lesson_cards WHERE lesson_id=?',
          [id],
        );
        for (const row of old)
          if (!cards.includes(String(row.card_id)))
            commands.push([
              'DELETE FROM lesson_cards WHERE lesson_id=? AND card_id=?',
              [id, String(row.card_id)],
            ]);
      }
      const previous = await this.db.rows(
        'SELECT card_id FROM lesson_cards WHERE lesson_id=?',
        [id],
      );
      cards.forEach((card, index) =>
        commands.push([
          previous.some((r) => r.card_id === card)
            ? 'UPDATE lesson_cards SET position_no=? WHERE lesson_id=? AND card_id=?'
            : 'INSERT INTO lesson_cards(position_no,lesson_id,card_id) VALUES(?,?,?)',
          [index + 1, id, card],
        ]),
      );
      await this.db.batch(commands);
    } else {
      const lesson = field(body?.lesson_id, 36),
        prompt = field(body.prompt, 2000);
      if (
        !Array.isArray(body.choices) ||
        body.choices.length < 2 ||
        body.choices.length > 6
      )
        throw new BadRequestException();
      const choices = body.choices.map((c) => field(c, 500));
      const correct = body.correct;
      if (
        typeof correct !== 'number' ||
        !Number.isInteger(correct) ||
        correct < 0 ||
        correct >= choices.length ||
        new Set(choices.map((c) => c.toLowerCase())).size !== choices.length
      )
        throw new BadRequestException();
      if (
        !(
          await this.db.rows('SELECT id FROM lessons WHERE id=? AND hidden=0', [
            lesson,
          ])
        ).length
      )
        throw new BadRequestException();
      if (
        (
          await this.db.rows(
            'SELECT q.id FROM questions q JOIN quizzes z ON q.quiz_id=z.id WHERE z.lesson_id=? AND q.prompt=? AND q.id<>?',
            [lesson, prompt, id],
          )
        ).length
      )
        throw new ConflictException();
      const commands: [string, (string | number)[]][] = [];
      if (edit) {
        if (
          (
            await this.db.rows(
              'SELECT question_id FROM quiz_answers WHERE question_id=?',
              [id],
            )
          ).length
        )
          throw new ConflictException();
        commands.push(
          ['DELETE FROM answer_keys WHERE question_id=?', [id]],
          ['DELETE FROM answer_options WHERE question_id=?', [id]],
        );
      }
      const [quiz] = await this.db.rows(
        'SELECT id FROM quizzes WHERE lesson_id=? ORDER BY id LIMIT 1',
        [lesson],
      );
      const quizId = quiz ? String(quiz.id) : randomUUID();
      if (!quiz)
        commands.push([
          'INSERT INTO quizzes(id,lesson_id,title) VALUES(?,?,?)',
          [quizId, lesson, 'Luyện tập'],
        ]);
      commands.push([
        edit
          ? 'UPDATE questions SET prompt=?,quiz_id=? WHERE id=?'
          : 'INSERT INTO questions(prompt,quiz_id,id) VALUES(?,?,?)',
        [prompt, quizId, id],
      ]);
      const linked = body.card_id === undefined && edit
        ? (await this.db.rows('SELECT card_id FROM questions WHERE id=?', [id]))[0]?.card_id
        : body.card_id;
      if (linked) {
        const card = field(linked, 36);
        if (!(await this.db.rows('SELECT 1 FROM lesson_cards WHERE lesson_id=? AND card_id=?', [lesson, card])).length)
          throw new BadRequestException();
        commands.push(['UPDATE questions SET card_id=? WHERE id=?', [card, id]]);
      } else if (edit) {
        commands.push(['UPDATE questions SET card_id=NULL WHERE id=?', [id]]);
      }
      choices.forEach((choice, index) =>
        commands.push([
          'INSERT INTO answer_options(question_id,option_no,content) VALUES(?,?,?)',
          [id, index + 1, choice],
        ]),
      );
      commands.push([
        'INSERT INTO answer_keys(question_id,option_no) VALUES(?,?)',
        [id, correct + 1],
      ]);
      await this.db.batch(commands);
    }
    return { id };
  }
}
