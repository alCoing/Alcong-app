import { formatAlarmTime, fromTimeParts, toTimeParts } from '../time';

describe('알림 시간', () => {
  it('24시간 값을 오전/오후로 바꾼다', () => {
    expect(toTimeParts('09:00')).toEqual({ pm: false, hour12: 9, minute: 0 });
    expect(toTimeParts('00:30')).toEqual({ pm: false, hour12: 12, minute: 30 });
    expect(toTimeParts('12:05')).toEqual({ pm: true, hour12: 12, minute: 5 });
    expect(toTimeParts('23:55')).toEqual({ pm: true, hour12: 11, minute: 55 });
  });

  it('잘못된 값은 오전 9시로', () => {
    expect(toTimeParts('nope')).toEqual({ pm: false, hour12: 9, minute: 0 });
  });

  it('다시 24시간 값으로 돌린다', () => {
    for (const v of ['00:00', '09:00', '12:05', '13:40', '23:55']) {
      expect(fromTimeParts(toTimeParts(v))).toBe(v);
    }
  });

  it('Figma처럼 보여 준다', () => {
    expect(formatAlarmTime('09:00')).toBe('오전 09:00');
    expect(formatAlarmTime('21:30')).toBe('오후 09:30');
  });
});
