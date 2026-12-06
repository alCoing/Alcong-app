import { dPlus, todayAnniversary, upcomingAnniversaries } from '@/lib/dday';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('dPlus — 우리가 만난 지 N일', () => {
  it('사귄 날을 1일로 센다', () => {
    expect(dPlus('2026-09-01', at(2026, 9, 1))).toBe(1);
    expect(dPlus('2026-09-01', at(2026, 9, 2))).toBe(2);
  });

  it('달과 해가 바뀌어도 날짜 단위로 센다', () => {
    expect(dPlus('2026-09-01', at(2026, 12, 6))).toBe(97);
    expect(dPlus('2025-12-31', at(2026, 1, 1))).toBe(2);
  });

  it('자정 직전과 직후를 다른 날로 센다', () => {
    expect(dPlus('2026-09-01', new Date(2026, 8, 1, 23, 59).getTime())).toBe(1);
    expect(dPlus('2026-09-01', new Date(2026, 8, 2, 0, 0).getTime())).toBe(2);
  });
});

describe('upcomingAnniversaries — 다가오는 기념일', () => {
  it('100일은 사귄 날 + 99일이다', () => {
    const list = upcomingAnniversaries('2026-09-01', 2, at(2026, 12, 6));
    expect(list).toEqual([
      { label: '100일', date: '2026-12-09', remain: 3 },
      { label: '200일', date: '2027-03-19', remain: 103 },
    ]);
  });

  it('1주년과 100일 단위를 가까운 순으로 섞는다', () => {
    const list = upcomingAnniversaries('2025-12-10', 3, at(2026, 12, 6));
    expect(list.map((a) => [a.label, a.date, a.remain])).toEqual([
      ['1주년', '2026-12-10', 4],
      ['400일', '2027-01-13', 38],
      ['500일', '2027-04-23', 138],
    ]);
  });

  it('오늘인 기념일은 remain 0으로 포함한다', () => {
    const [first] = upcomingAnniversaries('2026-09-01', 1, at(2026, 12, 9));
    expect(first).toEqual({ label: '100일', date: '2026-12-09', remain: 0 });
  });

  it('지난 기념일은 빼고, 요청한 개수만 준다', () => {
    const list = upcomingAnniversaries('2020-01-01', 4, at(2026, 12, 6));
    expect(list).toHaveLength(4);
    expect(list.every((a) => a.remain >= 0)).toBe(true);
  });
});

describe('todayAnniversary', () => {
  it('오늘이 기념일이면 돌려준다', () => {
    expect(todayAnniversary('2026-09-01', at(2026, 12, 9))?.label).toBe('100일');
    expect(todayAnniversary('2025-12-10', at(2026, 12, 10))?.label).toBe('1주년');
  });

  it('아니면 null', () => {
    expect(todayAnniversary('2026-09-01', at(2026, 12, 6))).toBeNull();
  });
});
