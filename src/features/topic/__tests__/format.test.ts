import { formatTopicDate, toCalendarMarks, toWeekDays, weekdayOf } from '../format';

describe('주제 날짜와 진행 표시', () => {
  it('카드 날짜는 "26.11.24 화"', () => {
    expect(formatTopicDate('2026-11-24')).toBe('26.11.24 화');
    expect(weekdayOf('2026-12-06')).toBe('일');
  });

  it('둘 다 한 날만 완료, 지난 날은 못 함, 오늘은 강조', () => {
    const days = toWeekDays(
      [
        { date: '2026-12-04', title: 'a', status: 'mine' },
        { date: '2026-12-05', title: 'b', status: 'both' },
        { date: '2026-12-06', title: 'c', status: 'none' },
      ],
      '2026-12-06',
    );
    expect(days.map((d) => d.state)).toEqual(['missed', 'done', 'today']);
    expect(days.map((d) => d.isToday)).toEqual([false, false, true]);
  });

  it('오늘 둘 다 끝내면 완료로 표시하고 오늘 강조는 유지', () => {
    const [day] = toWeekDays([{ date: '2026-12-06', title: 'c', status: 'both' }], '2026-12-06');
    expect(day).toEqual({ label: '일', isToday: true, state: 'done' });
  });

  it('달력은 둘 다 / 한 명만 표시하고 아무도 안 한 날은 비움', () => {
    expect(
      toCalendarMarks([
        { date: '2026-11-01', title: 'a', status: 'both' },
        { date: '2026-11-02', title: 'b', status: 'partner' },
        { date: '2026-11-03', title: 'c', status: 'none' },
      ]),
    ).toEqual({ '2026-11-01': 'both', '2026-11-02': 'one' });
  });
});
