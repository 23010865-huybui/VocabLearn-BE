import { initial, DAY, priority, schedule } from './schedule';
it('uses the six levels and caps mastery', () => {
  let row = initial;
  for (const days of [1, 3, 7, 14, 30, 30]) {
    const now = row.due + 1;
    row = schedule(row, true, now);
    expect(row.due).toBe(now + days * DAY);
  }
  expect(row.level).toBe(5);
});
it('decreases only once even with repeated mistakes and a correction', () => {
  const miss = schedule({ ...initial, level: 4 }, false, 100);
  expect(miss).toMatchObject({ level: 3, due: 100 + DAY });
  const again = schedule(miss, false, 200);
  expect(schedule(again, true, 300)).toMatchObject({
    level: 3,
    due: 100 + DAY,
    retryAt: 0,
  });
  expect(schedule(again, true, 100 + DAY).level).toBe(4);
  expect(schedule(initial, false, 100).level).toBe(0);
});
it('prioritizes overdue cards before new cards and retries', () => {
  expect(priority({ ...initial, due: 1 }, 100)[0]).toBe(0);
  expect(priority(initial, 100)[0]).toBe(1);
  expect(priority(schedule(initial, false, 10), 100)[0]).toBe(2);
});
it('TC-BE07 sorts older deadlines first and keeps future cards out of the queue', () => {
  const older = priority({ ...initial, due: 20 }, 100);
  const newer = priority({ ...initial, due: 50 }, 100);
  expect(older[1]).toBeLessThan(newer[1]);
  expect(priority({ ...initial, due: 101 }, 100)[0]).toBe(3);
});
