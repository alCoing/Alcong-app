import type { Timestamp, YearMonth } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** 시각 → `yyyyMM` (기기 시간대) */
export function toYearMonth(ts: Timestamp): YearMonth {
  const d = new Date(ts);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}`;
}

/** `yyyyMM` → [그 달 0시(로컬), 다음 달 0시). 월 경계는 기기 시간대 기준 */
export function monthRange(yyyyMM: YearMonth): [Timestamp, Timestamp] {
  const y = Number(yyyyMM.slice(0, 4));
  const m = Number(yyyyMM.slice(4, 6));
  return [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()];
}

/** 시각이 그 달 안인지 */
export function inMonth(ts: Timestamp, yyyyMM: YearMonth): boolean {
  const [from, to] = monthRange(yyyyMM);
  return ts >= from && ts < to;
}
