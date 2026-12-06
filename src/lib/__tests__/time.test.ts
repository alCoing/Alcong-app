import { HOUR, MINUTE } from '@/lib/clock';
import { formatRelative, formatRemaining, formatTime } from '@/lib/time';

describe('formatRemaining — 남은 시간', () => {
  it('시간과 분으로 보여 준다', () => {
    expect(formatRemaining(3 * HOUR + 12 * MINUTE + 59 * 1000)).toBe('3시간 12분');
    expect(formatRemaining(3 * HOUR)).toBe('3시간');
    expect(formatRemaining(45 * MINUTE)).toBe('45분');
  });

  it('1분이 안 남았거나 지났으면 "1분 미만"', () => {
    expect(formatRemaining(59 * 1000)).toBe('1분 미만');
    expect(formatRemaining(0)).toBe('1분 미만');
    expect(formatRemaining(-5000)).toBe('1분 미만');
  });
});

describe('formatTime — 오전/오후 시각', () => {
  const t = (h: number, m: number) => new Date(2026, 11, 6, h, m).getTime();

  it('12시간제로 보여 준다', () => {
    expect(formatTime(t(9, 5))).toBe('오전 9:05');
    expect(formatTime(t(0, 30))).toBe('오전 12:30');
    expect(formatTime(t(12, 0))).toBe('오후 12:00');
    expect(formatTime(t(15, 7))).toBe('오후 3:07');
  });
});

describe('formatRelative — 지난 시간', () => {
  const base = new Date(2026, 11, 6, 15, 0).getTime();

  it('방금, N분 전, N시간 전, 하루가 지나면 날짜', () => {
    expect(formatRelative(base - 30 * 1000, base)).toBe('방금');
    expect(formatRelative(base - 5 * MINUTE, base)).toBe('5분 전');
    expect(formatRelative(base - 3 * HOUR, base)).toBe('3시간 전');
    expect(formatRelative(new Date(2026, 11, 4, 10, 0).getTime(), base)).toBe('2026.12.04');
  });
});
