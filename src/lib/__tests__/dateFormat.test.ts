import { formatDistance, formatDuration, formatElapsed } from '@/lib/dateFormat';

describe('dateFormat', () => {
  it('경과 시간', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(65_000)).toBe('1:05');
    expect(formatElapsed(3_725_000)).toBe('1:02:05');
    expect(formatElapsed(-5)).toBe('0:00');
  });
  it('거리', () => {
    expect(formatDistance(0)).toBe('0m');
    expect(formatDistance(349.6)).toBe('350m');
    expect(formatDistance(1250)).toBe('1.3km');
  });
  it('걸린 시간', () => {
    expect(formatDuration(30)).toBe('1분 미만');
    expect(formatDuration(45 * 60)).toBe('45분');
    expect(formatDuration(2 * 3600)).toBe('2시간');
    expect(formatDuration(2 * 3600 + 5 * 60)).toBe('2시간 5분');
  });
});
