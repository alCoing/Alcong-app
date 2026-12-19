import { DAY, now } from '@/lib/clock';
import type { DateKey, Timestamp } from '@/types';

/** 로컬 시간 기준 `YYYY-MM-DD` */
export function dateKey(ts: Timestamp = now()): DateKey {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** `YYYY-MM-DD` → 그날 0시 (로컬) */
export function parseDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d.getTime());
}

/** 두 날짜 사이 일수 (b - a). 서머타임이 있어도 날짜 단위로 셉니다 */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((parseDateKey(b).getTime() - parseDateKey(a).getTime()) / DAY);
}

export function startOfDay(ts: Timestamp = now()): Timestamp {
  return parseDateKey(dateKey(ts)).getTime();
}

export function nextMidnight(ts: Timestamp = now()): Timestamp {
  return parseDateKey(addDays(dateKey(ts), 1)).getTime();
}

/** `YYYY-MM-DD` → `YYYY.MM.DD` */
export function formatDate(key: DateKey): string {
  return key.replaceAll('-', '.');
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** "화" */
export function weekdayOf(key: DateKey): string {
  return WEEKDAYS[parseDateKey(key).getDay()];
}

/** 짧은 날짜와 요일 "26.11.24 화" */
export function formatShortDate(key: DateKey): string {
  const d = parseDateKey(key);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getFullYear() % 100)}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${weekdayOf(key)}`;
}
