import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
  Get,
  Post,
  Delete,
  Controller,
  Param,
  Body,
  Headers,
  Header,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Database } from '../../database/database.module';
import { AuthService } from '../auth/auth.service';
import type { Command } from '../../database/catalog';

export function str(v: unknown, max = 120, optional = false) {
  if (optional && (v === undefined || v === null)) return '';
  if (typeof v !== 'string' || (!optional && !v.trim()) || v.length > max)
    throw new BadRequestException();
  return v.trim();
}
export function num(v: unknown, min = 0, max = 100) {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max)
    throw new BadRequestException();
  return v;
}
export function level(v: unknown) {
  if (typeof v !== 'string' || !/^([ABC][12])$/.test(v))
    throw new BadRequestException();
  return v;
}
export type Input = Record<string, unknown>;
function shuffle<T>(values: T[]) {
  const list = values.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const n = Math.floor(Math.random() * (i + 1));
    [list[i], list[n]] = [list[n], list[i]];
  }
  return list;
}
interface Task {
  prompt: string;
  options: string[];
  solution: string;
  explanation: string;
  card: string;
  audio: string;
}
export const catalogSQL =
  'SELECT v.id,v.word,v.meaning,v.example,v.translation,v.ipa,v.part_of_speech,v.cefr,v.image,v.audio_url,l.id AS lesson_id,l.topic_id,c.position_no FROM lesson_cards c JOIN lessons l ON l.id=c.lesson_id JOIN topics t ON t.id=l.topic_id JOIN vocabulary v ON v.id=c.card_id WHERE l.hidden=0 AND t.hidden=0 AND v.hidden=0';
export const boardSQL =
  "SELECT g.nickname,g.user_id,COUNT(DISTINCT p.card_id) AS learned FROM learning_goals g JOIN users u ON u.id=g.user_id LEFT JOIN learning_progress p ON p.user_id=g.user_id WHERE u.locked=0 AND u.role='user' AND g.nickname IS NOT NULL GROUP BY g.nickname,g.user_id ORDER BY learned DESC,g.nickname";
export const historySQL =
  'SELECT r.id,r.lesson_id,r.mode,r.started,z.finished,z.total,z.score,COALESCE(m.title,l.title) AS title FROM quiz_runs r JOIN quiz_results z ON r.id=z.id JOIN lessons l ON l.id=r.lesson_id LEFT JOIN run_quizzes m ON m.run_id=r.id';
@Injectable()
export class Learning {
  constructor(
    readonly db: Database,
    private auth: AuthService,
  ) {}
  async uid(raw: string) {
    const user = await this.auth.current(raw);
    if (!user) throw new UnauthorizedException();
    return user.id;
  }
  async dashboard(id: string) {
    const mine = (sql: string) => this.db.rows(sql, [id]);
    const [settings] = await this.db.rows(
      'SELECT * FROM learning_settings WHERE id=1',
    );
    const [goal] = await mine('SELECT * FROM learning_goals WHERE user_id=?');
    const events = await mine(
      'SELECT card_id,studied,quality,duration,source FROM learning_progress WHERE user_id=? ORDER BY studied DESC',
    );
    const xp = new Set(events.map((e) => e.card_id)).size * Number(settings.xp);
    const badges = await this.db.rows(
      'SELECT * FROM achievements ORDER BY threshold',
    );
    const earned = await mine(
      'SELECT badge_id,earned FROM user_achievements WHERE user_id=?',
    );
    for (const b of badges)
      if (
        xp >= Number(b.threshold) &&
        !earned.some((e) => e.badge_id === b.id)
      ) {
        try {
          await this.db.run(
            'INSERT INTO user_achievements(user_id,badge_id,earned) VALUES(?,?,?)',
            [id, String(b.id), Date.now()],
          );
          earned.push({ badge_id: b.id, earned: Date.now() });
        } catch (e) {
          if (!(e instanceof ConflictException)) throw e;
        }
      }
    const board = settings.ranking
      ? (await this.db.rows(boardSQL + ' LIMIT 100')).map((x) => ({
          nickname: x.nickname,
          xp: Number(x.learned) * Number(settings.xp),
        }))
      : [];
    return {
      xp,
      settings,
      goal,
      board,
      badges,
      earned,
      events,
      topics: await this.db.rows(
        'SELECT * FROM topics WHERE hidden=0 ORDER BY name',
      ),
      lessons: await this.db.rows(
        'SELECT l.* FROM lessons l JOIN topics t ON t.id=l.topic_id WHERE t.hidden=0 AND l.hidden=0 ORDER BY l.title',
      ),
      words: await this.db.rows(catalogSQL + ' ORDER BY l.title,c.position_no'),
      quizzes: await this.db.rows(
        'SELECT z.* FROM quizzes z JOIN lessons l ON z.lesson_id=l.id JOIN topics t ON t.id=l.topic_id WHERE t.hidden=0 AND l.hidden=0 AND EXISTS (SELECT 1 FROM questions q WHERE q.quiz_id=z.id AND q.hidden=0)',
      ),
      reviews: await mine('SELECT * FROM review_progress WHERE user_id=?'),
      favorites: await mine(
        'SELECT * FROM notebook_entries WHERE user_id=? ORDER BY saved_at DESC',
      ),
      sets: await mine(
        'SELECT * FROM vocabulary_sets WHERE user_id=? ORDER BY name',
      ),
      personal: await mine(
        'SELECT * FROM personal_vocabularies WHERE user_id=? ORDER BY word',
      ),
      feedback: await mine(
        'SELECT * FROM feedbacks WHERE user_id=? ORDER BY created DESC',
      ),
      notices: await this.db.rows(
        'SELECT * FROM notifications ORDER BY created DESC',
      ),
      history: await mine(
        historySQL + ' WHERE r.user_id=? ORDER BY z.finished DESC',
      ),
    };
  }
  async schedule(
    id: string,
    card: string,
    q: number,
    duration: number,
    source: string,
    now: number,
  ): Promise<Command[]> {
    const [old] = await this.db.rows(
      'SELECT * FROM review_progress WHERE user_id=? AND card_id=?',
      [id, card],
    );
    const reps = q >= 2 ? Number(old?.repetitions || 0) + 1 : 0;
    const ease = Math.min(
      3,
      Math.max(1.3, Number(old?.ease ?? 2.5) + [-0.25, -0.1, 0, 0.15][q]),
    );
    const days =
      q === 0
        ? 0
        : q === 1
          ? 1
          : reps === 1
            ? q === 3
              ? 4
              : 1
            : reps === 2
              ? 6
              : Math.min(365, Math.round(Number(old?.days) * ease));
    const keep =
      old && q >= 2 && Number(old.due) > now && Number(old.repetitions) > 0;
    const cmds: Command[] = [
      [
        'INSERT INTO learning_progress(id,user_id,card_id,studied,quality,duration,source) VALUES(?,?,?,?,?,?,?)',
        [randomUUID(), id, card, now, q, duration, source],
      ],
    ];
    if (!keep)
      cmds.push(
        [
          'DELETE FROM review_progress WHERE user_id=? AND card_id=?',
          [id, card],
        ],
        [
          'INSERT INTO review_progress(user_id,card_id,repetitions,days,ease,due) VALUES(?,?,?,?,?,?)',
          [id, card, reps, days, ease, now + (days ? days * 86400000 : 600000)],
        ],
      );
    return cmds;
  }
  async start(id: string, b: Input) {
    const lesson = str(b.lesson, 36),
      mode = str(b.mode, 20);
    if (
      !['meaning', 'reverse', 'fill', 'listen', 'match', 'custom'].includes(
        mode,
      )
    )
      throw new BadRequestException();
    const words = await this.db.rows(catalogSQL + ' AND l.id=?', [lesson]);
    const [quiz] = await this.db.rows(
      'SELECT z.* FROM quizzes z JOIN lessons l ON z.lesson_id=l.id JOIN topics t ON t.id=l.topic_id WHERE l.id=? AND l.hidden=0 AND t.hidden=0 AND z.id=?',
      [lesson, str(b.quiz, 36, true)],
    );
    let tasks: Task[] = [];
    if (mode === 'custom') {
      if (!quiz) throw new BadRequestException();
      const rows = await this.db.rows(
        'SELECT q.id,q.prompt,q.explanation,m.card_id,a.content,a.option_no,k.option_no AS solution FROM questions q LEFT JOIN question_words m ON m.question_id=q.id JOIN answer_options a ON a.question_id=q.id JOIN answer_keys k ON k.question_id=q.id WHERE q.hidden=0 AND q.quiz_id=?',
        [String(quiz.id)],
      );
      for (const key of new Set(rows.map((x) => x.id))) {
        const group = rows.filter((x) => x.id === key);
        tasks.push({
          card: words.some((w) => w.id === group[0].card_id)
            ? String(group[0].card_id)
            : '',
          prompt: String(group[0].prompt),
          options: shuffle(group.map((x) => String(x.content))),
          solution: String(
            group.find((x) => x.option_no === x.solution)?.content,
          ),
          explanation: String(group[0].explanation || ''),
          audio: '',
        });
      }
      tasks = shuffle(tasks).slice(0, Number(quiz.amount));
    } else {
      const target = mode === 'reverse' ? 'word' : 'meaning';
      const pool = shuffle(words)
        .filter(
          (w, i, all) =>
            mode !== 'match' ||
            all.findIndex((v) => v.meaning === w.meaning) === i,
        )
        .filter(
          (x) =>
            mode !== 'fill' ||
            String(x.example)
              .toLowerCase()
              .includes(String(x.word).toLowerCase()),
        )
        .slice(0, 10);
      for (const w of pool) {
        const word = String(w.word),
          example = String(w.example),
          pos = example.toLowerCase().indexOf(word.toLowerCase());
        const solution = String(
          mode === 'fill' || mode === 'listen' ? word : w[target],
        );
        const options =
          mode === 'match'
            ? shuffle(pool.map((v) => String(v.meaning)))
            : ['listen', 'fill'].includes(mode)
              ? []
              : shuffle([
                  solution,
                  ...shuffle(
                    [...new Set(words.map((v) => String(v[target])))].filter(
                      (v) => v !== solution,
                    ),
                  ).slice(0, 3),
                ]);
        tasks.push({
          card: String(w.id),
          solution,
          options,
          prompt:
            mode === 'reverse'
              ? String(w.meaning)
              : mode === 'fill'
                ? example.slice(0, pos) +
                  '____' +
                  example.slice(pos + word.length)
                : mode === 'listen'
                  ? 'Nghe và nhập lại từ'
                  : word,
          audio: mode === 'listen' ? word : '',
          explanation:
            word +
            ' · ' +
            String(w.meaning) +
            ' — ' +
            example +
            ' ' +
            String(w.translation || ''),
        });
      }
    }
    if (!tasks.length) throw new BadRequestException();
    const run = randomUUID(),
      started = Date.now(),
      seconds = Number(quiz?.seconds || 300);
    const payload = JSON.stringify(tasks);
    if (Buffer.byteLength(payload) > 65000) throw new BadRequestException();
    await this.db.run(
      'INSERT INTO quiz_runs(id,user_id,lesson_id,mode,started,seconds,payload) VALUES(?,?,?,?,?,?,?)',
      [run, id, lesson, mode, started, seconds, payload],
    );
    if (quiz && mode === 'custom')
      await this.db.run(
        'INSERT INTO run_quizzes(run_id,quiz_id,title) VALUES(?,?,?)',
        [run, String(quiz.id), String(quiz.title)],
      );
    return {
      id: run,
      seconds,
      tasks: tasks.map(({ prompt, options, audio }) => ({
        prompt,
        options,
        audio,
      })),
    };
  }
  async result(id: string, key: string, answers?: unknown) {
    const [run] = await this.db.rows(
      'SELECT * FROM quiz_runs WHERE id=? AND user_id=?',
      [key, id],
    );
    if (!run) throw new BadRequestException();
    const tasks = JSON.parse(String(run.payload)) as Task[];
    const now = Date.now();
    if (answers !== undefined) {
      if (!Array.isArray(answers) || answers.length !== tasks.length)
        throw new BadRequestException();
      if (
        (await this.db.rows('SELECT id FROM quiz_results WHERE id=?', [key]))
          .length
      )
        throw new ConflictException();
      const expired =
        now > Number(run.started) + Number(run.seconds) * 1000 + 3000;
      let score = 0;
      const commands: Command[] = [];
      for (const [i, t] of tasks.entries()) {
        const answer = expired ? '' : str(answers[i], 512, true);
        const correct = Number(
          answer.toLowerCase() === t.solution.trim().toLowerCase(),
        );
        score += correct;
        commands.push([
          'INSERT INTO quiz_result_details(result_id,position_no,answer,correct) VALUES(?,?,?,?)',
          [key, i, answer, correct],
        ]);
        if (t.card)
          commands.push(
            ...(await this.schedule(
              id,
              t.card,
              correct ? 2 : 0,
              0,
              'quiz',
              now + i,
            )),
          );
      }
      commands.unshift([
        'INSERT INTO quiz_results(id,finished,score,total) VALUES(?,?,?,?)',
        [key, now, score, tasks.length],
      ]);
      try {
        await this.db.batch(commands);
      } catch {
        throw new ConflictException();
      }
    }
    const [result] = await this.db.rows(
      'SELECT * FROM quiz_results WHERE id=?',
      [key],
    );
    if (!result) throw new BadRequestException();
    const details = await this.db.rows(
      'SELECT * FROM quiz_result_details WHERE result_id=? ORDER BY position_no',
      [key],
    );
    return {
      ...result,
      mode: run.mode,
      lesson: run.lesson_id,
      details: tasks.map((t, i) => ({ ...t, ...details[i] })),
    };
  }
}

@Controller('api/learn')
export class LearnerController {
  constructor(private app: Learning) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  async home(@Headers('cookie') raw: string) {
    return this.app.dashboard(await this.app.uid(raw));
  }
  @Get('results/:id')
  @Header('Cache-Control', 'no-store')
  async read(@Headers('cookie') raw: string, @Param('id') key: string) {
    return this.app.result(await this.app.uid(raw), key);
  }
  @Post(':kind')
  async write(
    @Headers('cookie') raw: string,
    @Param('kind') kind: string,
    @Body() b: Input,
  ) {
    const id = await this.app.uid(raw),
      db = this.app.db;
    if (!b) throw new BadRequestException();
    switch (kind) {
      case 'start':
        return this.app.start(id, b);
      case 'submit':
        if (!Array.isArray(b.answers)) throw new BadRequestException();
        return this.app.result(id, str(b.id, 36), b.answers);
      case 'rate':
      case 'favorite': {
        const card = str(b.card, 36);
        if (!(await db.rows(catalogSQL + ' AND v.id=?', [card])).length)
          throw new BadRequestException();
        if (kind === 'rate')
          await db.batch(
            await this.app.schedule(
              id,
              card,
              num(b.quality, 0, 3),
              num(b.duration, 0, 600),
              'flash',
              Date.now(),
            ),
          );
        else {
          const cmds: Command[] = [
            [
              'DELETE FROM notebook_entries WHERE user_id=? AND card_id=?',
              [id, card],
            ],
          ];
          if (b.save === true)
            cmds.push([
              'INSERT INTO notebook_entries(user_id,card_id,note,saved_at) VALUES(?,?,?,?)',
              [id, card, str(b.note, 1000, true), Date.now()],
            ]);
          else if (b.save !== false) throw new BadRequestException();
          await db.batch(cmds);
        }
        break;
      }
      case 'goals': {
        const nickname = str(b.nickname, 50, true);
        try {
          await db.batch([
            ['DELETE FROM learning_goals WHERE user_id=?', [id]],
            [
              "INSERT INTO learning_goals(user_id,target,nickname,level) VALUES(?,?,NULLIF(?,''),?)",
              [id, num(b.target, 1), nickname, level(b.level)],
            ],
          ]);
        } catch (err) {
          if (err instanceof BadRequestException) throw err;
          throw new ConflictException();
        }
        break;
      }
      case 'sets':
        await db.run(
          'INSERT INTO vocabulary_sets(id,user_id,name) VALUES(?,?,?)',
          [randomUUID(), id, str(b.name, 100)],
        );
        break;
      case 'personal': {
        const set = str(b.set_id, 36);
        if (
          !(
            await db.rows(
              'SELECT id FROM vocabulary_sets WHERE id=? AND user_id=?',
              [set, id],
            )
          ).length
        )
          throw new BadRequestException();
        await db.run(
          b.id
            ? 'UPDATE personal_vocabularies SET word=?,meaning=?,note=?,set_id=? WHERE user_id=? AND id=?'
            : 'INSERT INTO personal_vocabularies(word,meaning,note,set_id,user_id,id) VALUES(?,?,?,?,?,?)',
          [
            str(b.word, 128),
            str(b.meaning, 512),
            str(b.note, 1000, true),
            set,
            id,
            b.id ? str(b.id, 36) : randomUUID(),
          ],
        );
        break;
      }
      case 'feedback':
        await db.run(
          'INSERT INTO feedbacks(id,user_id,category,content,status,created) VALUES(?,?,?,?,0,?)',
          [
            randomUUID(),
            id,
            str(b.category, 50),
            str(b.content, 2000),
            Date.now(),
          ],
        );
        break;
      default:
        throw new BadRequestException();
    }
    return { ok: true };
  }
  @Delete(':kind/:id')
  async remove(
    @Headers('cookie') raw: string,
    @Param('kind') kind: string,
    @Param('id') key: string,
  ) {
    const id = await this.app.uid(raw);
    if (!['personal', 'sets'].includes(kind)) throw new BadRequestException();
    await this.app.db.run(
      'DELETE FROM ' +
        (kind === 'sets' ? 'vocabulary_sets' : 'personal_vocabularies') +
        ' WHERE user_id=? AND id=?',
      [id, key],
    );
    return { ok: true };
  }
}
