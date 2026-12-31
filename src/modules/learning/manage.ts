import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Headers,
  Header,
  UseGuards,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import { AdminGuard, AdminController } from '../auth/admin.controller';
import { cleanName, nameKey } from '../../database/display-names';
import {
  Learning,
  level,
  num,
  str,
  historySQL,
  boardSQL,
  type Input,
} from './learning';
import type { Command } from '../../database/catalog';
const media = (v: unknown, icon = false) => {
  const s = str(v, 1000, true);
  if (
    s &&
    !/^https:\/\/[^\s]+$/i.test(s) &&
    !(icon && s.length <= 16 && !s.includes('/'))
  )
    throw new BadRequestException();
  return s;
};
@Controller('api/manage')
@UseGuards(AdminGuard)
export class ManageController {
  constructor(private app: Learning) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  async home() {
    const db = this.app.db;
    return {
      users: await db.rows(
        'SELECT u.id,u.email,u.display_name,u.role,u.locked,u.created_at, COUNT(DISTINCT p.card_id) AS learned,MAX(p.studied) AS recent FROM users u LEFT JOIN learning_progress p ON p.user_id=u.id GROUP BY u.id,u.email,u.display_name,u.role,u.locked,u.created_at ORDER BY u.created_at DESC,u.id',
      ),
      topics: await db.rows('SELECT * FROM topics ORDER BY name'),
      lessons: await db.rows('SELECT * FROM lessons ORDER BY title'),
      vocabulary: await db.rows('SELECT * FROM vocabulary ORDER BY word'),
      cards: await db.rows('SELECT * FROM lesson_cards ORDER BY position_no'),
      quizzes: await db.rows('SELECT * FROM quizzes ORDER BY title'),
      questions: await db.rows(
        'SELECT q.*,m.card_id FROM questions q LEFT JOIN question_words m ON m.question_id=q.id ORDER BY prompt',
      ),
      options: await db.rows(
        'SELECT o.*,k.option_no AS solution FROM answer_options o JOIN answer_keys k ON k.question_id=o.question_id ORDER BY o.option_no',
      ),
      achievements: await db.rows(
        'SELECT * FROM achievements ORDER BY threshold',
      ),
      feedbacks: await db.rows(
        'SELECT f.*,u.display_name FROM feedbacks f JOIN users u ON f.user_id=u.id ORDER BY f.created DESC',
      ),
      notifications: await db.rows(
        'SELECT * FROM notifications ORDER BY created DESC',
      ),
      history: await db.rows(
        historySQL.replace('SELECT r.id', 'SELECT r.user_id,r.id') +
          ' ORDER BY z.finished DESC',
      ),
      events: await db.rows(
        'SELECT * FROM learning_progress ORDER BY studied DESC',
      ),
      ranking: await db.rows(boardSQL),
      settings: (
        await db.rows('SELECT * FROM learning_settings WHERE id=1')
      )[0],
    };
  }
  @Get('results/:id')
  @Header('Cache-Control', 'no-store')
  async result(@Param('id') id: string) {
    const [row] = await this.app.db.rows(
      'SELECT user_id FROM quiz_runs WHERE id=?',
      [id],
    );
    if (!row) throw new BadRequestException();
    return this.app.result(String(row.user_id), id);
  }
  @Post(':kind')
  async save(
    @Headers('cookie') raw: string,
    @Param('kind') kind: string,
    @Body() b: Input,
  ) {
    if (!b) throw new BadRequestException();
    const db = this.app.db,
      id = b.id ? str(b.id, 36) : randomUUID();
    const old = new AdminController(db);
    const insert = (
      table: string,
      fields: string[],
      values: (number | string)[],
    ): Command => [
      b.id
        ? 'UPDATE ' +
          table +
          ' SET ' +
          fields.map((k) => k + '=?').join(',') +
          ' WHERE id=?'
        : 'INSERT INTO ' +
          table +
          '(' +
          fields.join(',') +
          ',id) VALUES(' +
          fields.map(() => '?').join(',') +
          ',?)',
      [...values, id],
    ];
    const commands: Command[] = [];
    switch (kind) {
      case 'users': {
        if (
          id === (await this.app.uid(raw)) ||
          !['user', 'admin'].includes(String(b.role))
        )
          throw new ForbiddenException();
        const name = cleanName(str(b.display_name, 100)),
          email = str(b.email, 254).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          throw new BadRequestException();
        const fields = ['email', 'display_name', 'display_name_key', 'role'],
          values: (string | number)[] = [
            email,
            name,
            nameKey(name),
            String(b.role),
          ];
        if (!b.id) {
          const pass = str(b.password, 72);
          if (pass.length < 8 || Buffer.byteLength(pass) > 72)
            throw new BadRequestException();
          fields.push('password_hash', 'created_at');
          values.push(await hash(pass, 12), Date.now());
        } else
          commands.push(
            ['DELETE FROM auth_sessions WHERE user_id=?', [id]],
            ['DELETE FROM password_resets WHERE user_id=?', [id]],
          );
        commands.push(insert('users', fields, values));
        break;
      }
      case 'topics':
        commands.push(
          insert(
            'topics',
            ['name', 'english', 'description', 'image', 'level'],
            [
              str(b.name, 100),
              str(b.english, 100, true),
              str(b.description, 1000, true),
              media(b.image, true),
              level(b.level),
            ],
          ),
        );
        break;
      case 'vocabulary': {
        const lesson = str(b.lesson_id, 36);
        if (
          !(await db.rows('SELECT id FROM lessons WHERE id=?', [lesson])).length
        )
          throw new BadRequestException();
        const word = str(b.word, 128),
          meaning = str(b.meaning, 512);
        if (
          (
            await db.rows(
              'SELECT id FROM vocabulary WHERE LOWER(word)=LOWER(?) AND LOWER(meaning)=LOWER(?) AND id<>?',
              [word, meaning, id],
            )
          ).length
        )
          throw new ConflictException();
        commands.push(
          insert(
            'vocabulary',
            [
              'word',
              'meaning',
              'part_of_speech',
              'ipa',
              'cefr',
              'example',
              'translation',
              'image',
              'audio_url',
            ],
            [
              word,
              meaning,
              str(b.part_of_speech, 32),
              str(b.ipa, 160, true),
              level(b.cefr),
              str(b.example, 2000),
              str(b.translation, 2000, true),
              media(b.image, true),
              media(b.audio_url),
            ],
          ),
        );
        if (b.previous && b.previous !== lesson)
          commands.push([
            'DELETE FROM lesson_cards WHERE card_id=? AND lesson_id=?',
            [id, str(b.previous, 36)],
          ]);
        if (
          !(
            await db.rows(
              'SELECT card_id FROM lesson_cards WHERE lesson_id=? AND card_id=?',
              [lesson, id],
            )
          ).length
        ) {
          const [row] = await db.rows(
            'SELECT MAX(position_no) AS n FROM lesson_cards WHERE lesson_id=?',
            [lesson],
          );
          commands.push([
            'INSERT INTO lesson_cards(lesson_id,card_id,position_no) VALUES(?,?,?)',
            [lesson, id, Number(row.n || 0) + 1],
          ]);
        }
        break;
      }
      case 'lessons':
        if (Array.isArray(b.cards) && b.cards.length)
          return old.save('lessons', b);
        commands.push(
          insert(
            kind,
            ['title', 'topic_id'],
            [str(b.title, 200), str(b.topic_id, 36)],
          ),
        );
        break;
      case 'quizzes':
        commands.push(
          insert(
            kind,
            ['title', 'lesson_id', 'difficulty', 'amount', 'seconds'],
            [
              str(b.title, 150),
              str(b.lesson_id, 36),
              level(b.difficulty),
              num(b.amount, 1, 30),
              num(b.seconds, 10, 7200),
            ],
          ),
        );
        break;
      case 'questions': {
        if (
          !Array.isArray(b.choices) ||
          b.choices.length < 2 ||
          b.choices.length > 6
        )
          throw new BadRequestException();
        const choices = b.choices.map((v) => str(v, 500));
        if (
          new Set(choices.map((c) => c.toLowerCase())).size !== choices.length
        )
          throw new BadRequestException();
        const correct = num(b.correct, 1, choices.length);
        if (b.id)
          commands.push(
            ['DELETE FROM answer_keys WHERE question_id=?', [id]],
            ['DELETE FROM answer_options WHERE question_id=?', [id]],
          );
        commands.push(
          insert(
            kind,
            ['quiz_id', 'prompt', 'explanation'],
            [
              str(b.quiz_id, 36),
              str(b.prompt, 1600),
              str(b.explanation, 800, true),
            ],
          ),
        );

        commands.push(['DELETE FROM question_words WHERE question_id=?', [id]]);
        if (b.card_id) {
          const card = str(b.card_id, 36);
          if (
            !(
              await db.rows(
                'SELECT c.card_id FROM lesson_cards c JOIN quizzes z ON z.lesson_id=c.lesson_id WHERE z.id=? AND c.card_id=?',
                [str(b.quiz_id, 36), card],
              )
            ).length
          )
            throw new BadRequestException();
          commands.push([
            'INSERT INTO question_words(question_id,card_id) VALUES(?,?)',
            [id, card],
          ]);
        }
        choices.forEach((c, i) =>
          commands.push([
            'INSERT INTO answer_options(question_id,option_no,content) VALUES(?,?,?)',
            [id, i + 1, c],
          ]),
        );
        commands.push([
          'INSERT INTO answer_keys(question_id,option_no) VALUES(?,?)',
          [id, correct],
        ]);
        break;
      }
      case 'feedbacks':
        commands.push([
          'UPDATE feedbacks SET reply=?,status=? WHERE id=?',
          [str(b.reply, 2000, true), num(b.status, 0, 2), id],
        ]);
        break;
      case 'notifications':
        commands.push(
          insert(
            kind,
            ['title', 'content', 'created'],
            [str(b.title, 150), str(b.content, 2000), Date.now()],
          ),
        );
        break;
      case 'achievements':
        commands.push(
          insert(
            kind,
            ['name', 'symbol', 'threshold'],
            [str(b.name, 100), str(b.symbol, 40), num(b.threshold, 1, 100000)],
          ),
        );
        break;
      case 'settings':
        commands.push([
          'UPDATE learning_settings SET xp=?,ranking=? WHERE id=1',
          [num(b.xp, 1, 100), num(b.ranking, 0, 1)],
        ]);
        break;
      case 'ranking':
        commands.push([
          'UPDATE learning_goals SET nickname=NULL WHERE user_id=?',
          [id],
        ]);
        break;
      default:
        throw new BadRequestException();
    }
    if (!b.id && b.announce === true && ['topics', 'lessons'].includes(kind))
      commands.push([
        'INSERT INTO notifications(id,title,content,created) VALUES(?,?,?,?)',
        [
          randomUUID(),
          kind === 'topics' ? 'Chủ đề mới' : 'Bài học mới',
          str(kind === 'topics' ? b.name : b.title, 200),
          Date.now(),
        ],
      ]);
    try {
      await db.batch(commands);
    } catch {
      throw new ConflictException();
    }
    return { id };
  }
  @Delete(':kind/:id')
  async remove(
    @Headers('cookie') raw: string,
    @Param('kind') kind: string,
    @Param('id') id: string,
  ) {
    if (
      ![
        'users',
        'topics',
        'lessons',
        'vocabulary',
        'questions',
        'quizzes',
        'achievements',
        'notifications',
      ].includes(kind)
    )
      throw new BadRequestException();
    const cmds: Command[] = [];
    if (kind === 'users') {
      if (id === (await this.app.uid(raw))) throw new ForbiddenException();
      for (const t of ['review_progress', 'notebook_entries'])
        cmds.push(['DELETE FROM ' + t + ' WHERE user_id=?', [id]]);
      cmds.push(['DELETE FROM guest_reviews WHERE learner=?', ['user:' + id]]);
    }
    if (kind === 'questions')
      cmds.push(
        ['DELETE FROM answer_keys WHERE question_id=?', [id]],
        ['DELETE FROM answer_options WHERE question_id=?', [id]],
      );
    if (kind === 'vocabulary')
      cmds.push(['DELETE FROM lesson_cards WHERE card_id=?', [id]]);
    if (kind === 'lessons')
      cmds.push(['DELETE FROM lesson_cards WHERE lesson_id=?', [id]]);
    cmds.push(['DELETE FROM ' + kind + ' WHERE id=?', [id]]);
    try {
      await this.app.db.batch(cmds);
    } catch {
      throw new ConflictException();
    }
    return { ok: true };
  }
}
