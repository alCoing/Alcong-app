import { formatTime } from '@/lib/time';
import type { Timestamp } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** 그림 카드 날짜 "11.22" */
export function formatShortDate(ts: Timestamp): string {
  const d = new Date(ts);
  return `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

/** 그림 상세 날짜 "26.11.22 오후 8:39" */
export function formatDrawingDateTime(ts: Timestamp): string {
  const d = new Date(ts);
  const yy = pad(d.getFullYear() % 100);
  return `${yy}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${formatTime(ts)}`;
}
