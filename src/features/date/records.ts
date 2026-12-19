/** 월별 기록 목록용 순수 함수: 달 이동, 달력 표시, 월 요약, 하루 필터 */
import { dateKey } from '@/lib/date';
import type { DateKey, DateListItem, Timestamp, YearMonth } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** 시각 → `yyyyMM` (기기 시간대) */
export function toYearMonth(ts: Timestamp): YearMonth {
  const d = new Date(ts);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}`;
}

/** 달을 n달 옮긴다 (연도를 넘어가도 맞다) */
export function shiftMonth(yyyyMM: YearMonth, n: number): YearMonth {
  const y = Number(yyyyMM.slice(0, 4));
  const m = Number(yyyyMM.slice(4, 6));
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}`;
}

/** 달력에 넘기는 그 달의 1일 `YYYY-MM-01` */
export function monthStartKey(yyyyMM: YearMonth): DateKey {
  return `${yyyyMM.slice(0, 4)}-${yyyyMM.slice(4, 6)}-01`;
}

/** 아직 오지 않은 달인지 */
export function isFutureMonth(yyyyMM: YearMonth, nowTs: Timestamp): boolean {
  return yyyyMM > toYearMonth(nowTs);
}

/** "2026년 12월" */
export function formatMonth(yyyyMM: YearMonth): string {
  return `${yyyyMM.slice(0, 4)}년 ${Number(yyyyMM.slice(4, 6))}월`;
}

/** 데이트가 있는 날 (달력에 표시). 값은 달력의 표시 종류 "both"(채운 동그라미)로 통일 */
export function datesByDay(items: DateListItem[]): Record<DateKey, 'both'> {
  const days: Record<DateKey, 'both'> = {};
  for (const it of items) days[dateKey(it.startedAt)] = 'both';
  return days;
}

export function itemsOnDay(items: DateListItem[], day: DateKey | null): DateListItem[] {
  return day ? items.filter((it) => dateKey(it.startedAt) === day) : items;
}

/** 월 요약: 데이트 횟수, 총 거리, 사진 수 */
export function summarizeMonth(items: DateListItem[]) {
  return {
    count: items.length,
    distanceM: items.reduce((sum, it) => sum + it.distanceM, 0),
    photoCount: items.reduce((sum, it) => sum + it.photoCount, 0),
  };
}
