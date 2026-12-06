import { DAY, HOUR, MINUTE, now } from '@/lib/clock';
import { dateKey, formatDate } from '@/lib/date';
import type { Timestamp } from '@/types';

/**
 * 남은 시간 표시 ("3시간 12분", "45분", "1분 미만").
 * 1분 간격으로 갱신하는 화면용이라 초는 보여 주지 않습니다.
 */
export function formatRemaining(ms: number): string {
  if (ms < MINUTE) return '1분 미만';
  const h = Math.floor(ms / HOUR);
  const m = Math.floor((ms % HOUR) / MINUTE);
  if (h === 0) return `${m}분`;
  if (m === 0) return `${h}시간`;
  return `${h}시간 ${m}분`;
}

/** "오전 9:05", "오후 12:30" */
export function formatTime(ts: Timestamp): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h < 12 ? '오전' : '오후'} ${h12}:${m}`;
}

/** "방금", "5분 전", "3시간 전", 하루가 지나면 날짜 */
export function formatRelative(ts: Timestamp, base: Timestamp = now()): string {
  const diff = base - ts;
  if (diff < MINUTE) return '방금';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  return formatDate(dateKey(ts));
}
