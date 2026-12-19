import type { TimeRange } from './types';

/** 이 시각이 시간대 안인지 (양 끝 포함) */
export const inRange = (takenAt: number, range: TimeRange) =>
  takenAt >= range.from && takenAt <= range.to;

/** 시간대 밖의 사진을 뺀다. 소스가 이미 걸러 주지만, 직접 고른 사진·가짜 소스는 한 번 더 확인한다 */
export function filterByRange<T extends { takenAt: number }>(
  items: readonly T[],
  range: TimeRange,
) {
  return items.filter((m) => inRange(m.takenAt, range));
}
