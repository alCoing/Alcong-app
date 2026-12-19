import {
  addDays,
  dateKey,
  daysBetween,
  formatDate,
  formatShortDate,
  nextMidnight,
  weekdayOf,
} from '@/lib/date';
import { josa } from '@/lib/text';

describe('날짜 계산', () => {
  it('로컬 날짜 키', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
  });

  it('달과 해를 넘겨 더하고 뺀다', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('2027-01-02', '2026-12-30')).toBe(-3);
  });

  it('다음 자정', () => {
    expect(nextMidnight(new Date(2026, 11, 6, 15).getTime())).toBe(new Date(2026, 11, 7).getTime());
  });

  it('점으로 보여 준다', () => {
    expect(formatDate('2026-12-06')).toBe('2026.12.06');
  });
});

describe('josa — 받침에 맞는 조사', () => {
  it('받침이 있으면 앞의 것, 없으면 뒤의 것', () => {
    expect(josa('준호', '이', '가')).toBe('준호가');
    expect(josa('콩떡', '이', '가')).toBe('콩떡이');
    expect(josa('Tom', '이', '가')).toBe('Tom가');
  });
});

describe('formatShortDate', () => {
  it('날짜와 요일을 짧게 보여 준다', () => {
    expect(formatShortDate('2026-11-24')).toBe('26.11.24 화');
    expect(weekdayOf('2026-12-06')).toBe('일');
  });
});
