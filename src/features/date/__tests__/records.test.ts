import type { DateListItem } from '@/types';

import {
  datesByDay,
  formatMonth,
  isFutureMonth,
  itemsOnDay,
  monthStartKey,
  shiftMonth,
  summarizeMonth,
  toYearMonth,
} from '../records';

const item = (id: string, at: number, over: Partial<DateListItem> = {}): DateListItem => ({
  id,
  status: 'ENDED',
  startedAt: at,
  endedAt: at + 3_600_000,
  coverPhoto: null,
  placeNames: [],
  distanceM: 1000,
  durationSec: 3600,
  photoCount: 2,
  ...over,
});

describe('달 계산', () => {
  it('연도를 넘어 이동한다', () => {
    expect(shiftMonth('202612', 1)).toBe('202701');
    expect(shiftMonth('202601', -1)).toBe('202512');
    expect(shiftMonth('202606', 0)).toBe('202606');
  });

  it('시각을 yyyyMM으로, 달력용 1일 키로 바꾼다', () => {
    expect(toYearMonth(new Date(2026, 11, 31, 23, 59).getTime())).toBe('202612');
    expect(monthStartKey('202603')).toBe('2026-03-01');
    expect(formatMonth('202603')).toBe('2026년 3월');
  });

  it('이번 달까지는 미래가 아니다', () => {
    const nowTs = new Date(2026, 11, 19).getTime();
    expect(isFutureMonth('202612', nowTs)).toBe(false);
    expect(isFutureMonth('202701', nowTs)).toBe(true);
  });
});

describe('월 목록', () => {
  const d5a = new Date(2026, 11, 5, 10).getTime();
  const d5b = new Date(2026, 11, 5, 19).getTime();
  const d9 = new Date(2026, 11, 9, 12).getTime();
  const items = [
    item('a', d5a),
    item('b', d5b, { distanceM: 500, photoCount: 0 }),
    item('c', d9, { distanceM: 2500, photoCount: 4 }),
  ];

  it('데이트가 있는 날을 모은다 (하루 두 번이어도 한 번)', () => {
    expect(Object.keys(datesByDay(items)).sort()).toEqual(['2026-12-05', '2026-12-09']);
  });

  it('하루로 걸러내고, 날을 안 고르면 전체', () => {
    expect(itemsOnDay(items, '2026-12-05').map((i) => i.id)).toEqual(['a', 'b']);
    expect(itemsOnDay(items, '2026-12-06')).toEqual([]);
    expect(itemsOnDay(items, null)).toHaveLength(3);
  });

  it('월 요약: 횟수, 총 거리, 사진 수', () => {
    expect(summarizeMonth(items)).toEqual({ count: 3, distanceM: 4000, photoCount: 6 });
    expect(summarizeMonth([])).toEqual({ count: 0, distanceM: 0, photoCount: 0 });
  });
});
