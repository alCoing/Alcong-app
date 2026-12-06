import { formatDrawingDateTime, formatShortDate } from '../format';

describe('그림 날짜', () => {
  const ts = new Date(2026, 10, 22, 20, 39).getTime();

  it('카드에는 월.일', () => {
    expect(formatShortDate(ts)).toBe('11.22');
    expect(formatShortDate(new Date(2026, 0, 5).getTime())).toBe('01.05');
  });

  it('상세에는 연.월.일과 시각', () => {
    expect(formatDrawingDateTime(ts)).toBe('26.11.22 오후 8:39');
  });
});
