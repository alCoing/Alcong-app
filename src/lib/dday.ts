import { now } from '@/lib/clock';
import { addDays, dateKey, daysBetween, parseDateKey } from '@/lib/date';
import type { DateKey, Timestamp } from '@/types';

/** "우리가 만난 지 N일". 사귄 날을 1일로 셉니다 */
export function dPlus(startedAt: DateKey, ts: Timestamp = now()): number {
  return daysBetween(startedAt, dateKey(ts)) + 1;
}

export interface Anniversary {
  /** "100일", "1주년" */
  label: string;
  date: DateKey;
  /** 오늘부터 남은 일수. 0이면 오늘 */
  remain: number;
}

/**
 * 다가오는 기념일 (100일 단위, 1주년 단위), 가까운 순.
 * N일째 되는 날은 사귄 날 + (N - 1)일입니다.
 */
export function upcomingAnniversaries(
  startedAt: DateKey,
  count = 4,
  ts: Timestamp = now(),
): Anniversary[] {
  const today = dateKey(ts);
  const list: Anniversary[] = [];

  for (let n = 100; n <= 10000; n += 100) {
    const date = addDays(startedAt, n - 1);
    const remain = daysBetween(today, date);
    if (remain < 0) continue;
    list.push({ label: `${n}일`, date, remain });
    if (list.length >= count) break;
  }

  const start = parseDateKey(startedAt);
  let years = 0;
  for (let y = 1; y <= 100 && years < count; y++) {
    const d = new Date(start.getFullYear() + y, start.getMonth(), start.getDate());
    // 2월 29일에 사귀었으면 평년에는 3월 1일이 됨
    const date = dateKey(d.getTime());
    const remain = daysBetween(today, date);
    if (remain < 0) continue;
    list.push({ label: `${y}주년`, date, remain });
    years++;
  }

  return list.sort((a, b) => a.remain - b.remain).slice(0, count);
}

/** 오늘이 기념일이면 그 기념일 */
export function todayAnniversary(startedAt: DateKey, ts: Timestamp = now()): Anniversary | null {
  return upcomingAnniversaries(startedAt, 2, ts).find((a) => a.remain === 0) ?? null;
}
