import { ConflictException, Injectable } from '@nestjs/common';
import { ProgressStore } from '../../database/progress.store';
import { schedule, initial, priority } from './schedule';

const cards = [
  ['commute', 'đi lại hằng ngày', 'I commute to work by train.'],
  ['errand', 'việc vặt cần đi làm', 'I have an errand to run before lunch.'],
  ['unwind', 'thư giãn', 'I read to unwind after work.'],
  ['habit', 'thói quen', 'Walking every morning is a healthy habit.'],
  ['tidy', 'dọn dẹp', 'I tidy my desk before dinner.'],
  ['chores', 'việc nhà', 'We share the household chores.'],
];
@Injectable()
export class ReviewsService {
  constructor(private readonly store: ProgressStore) {}
  async deck(learner: string) {
    const rows = new Map(
      (await this.store.all(learner)).map((r) => [r.word, r]),
    );
    const now = Date.now();
    return cards
      .map(([word, meaning, example]) => {
        const progress = rows.get(word) ?? initial;
        const [rank, order] = priority(progress, now);
        return { word, meaning, example, ...progress, rank, order };
      })
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
      .map(({ rank, order: _order, ...card }) => ({
        ...card,
        ready: rank < 3,
        retry: rank === 2,
      }));
  }
  async review(
    learner: string,
    word: string,
    correct: boolean,
    revision: number,
  ) {
    const card = (await this.deck(learner))[0];
    if (!card.ready || card.word !== word || card.revision !== revision)
      throw new ConflictException();
    await this.store.save(learner, {
      word,
      ...schedule(card, correct, Date.now()),
    });
    return this.deck(learner);
  }
}
