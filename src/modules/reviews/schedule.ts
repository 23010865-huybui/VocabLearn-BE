export const DAY = 86400000;
const intervals = [0, 1, 3, 7, 14, 30];
export interface Progress {
  level: number;
  due: number;
  retryAt: number;
  revision: number;
}
export const initial: Progress = { level: 0, due: 0, retryAt: 0, revision: 0 };

export function schedule(
  row: Progress,
  correct: boolean,
  now: number,
): Progress {
  const retryAt = correct ? 0 : now;
  const revision = row.revision + 1;
  // A retry is practice only. At the next due date a new session starts.
  if (row.retryAt && row.due > now) return { ...row, retryAt, revision };
  const level = Math.min(5, Math.max(0, row.level + (correct ? 1 : -1)));
  return {
    level,
    due: now + (correct ? intervals[level] : 1) * DAY,
    retryAt,
    revision,
  };
}

export function priority(row: Progress, now: number) {
  if (row.due && row.due <= now) return [0, row.due];
  if (!row.due) return [1, 0];
  if (row.retryAt) return [2, row.retryAt];
  return [3, row.due];
}
