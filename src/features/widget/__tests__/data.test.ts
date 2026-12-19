import { parseDateKey } from '@/lib/date';

import {
  buildWidgetProps,
  buildWidgetTimeline,
  EMPTY_WIDGET_PROPS,
  type WidgetSource,
  withoutNulls,
} from '../data';

const src = (patch: Partial<WidgetSource> = {}): WidgetSource => ({
  startedAt: '2026-08-17',
  partnerName: '자기',
  ...patch,
});

// 2026-11-21 정오
const ts = parseDateKey('2026-11-21').getTime() + 12 * 60 * 60 * 1000;

describe('위젯 값', () => {
  it('D+N과 잠금화면 문구를 만든다', () => {
    const p = buildWidgetProps(src(), ts);
    expect(p.days).toBe(97);
    expect(p.daysText).toBe('97일');
    expect(p.lockLine).toBe('♥ D+97');
    expect(p.partnerName).toBe('자기');
  });

  it('사귄 날짜가 없으면 하트만', () => {
    const p = buildWidgetProps(src({ startedAt: null }), ts);
    expect(p.days).toBeNull();
    expect(p.daysText).toBe('♥');
    expect(p.lockLine).toBe('♥ 알콩');
  });
});

describe('위젯 타임라인', () => {
  it('자정마다 D+N이 하루씩 늘어난다', () => {
    const entries = buildWidgetTimeline(src(), ts, 3);
    expect(entries).toHaveLength(4);
    expect(entries.map((e) => e.props.days)).toEqual([97, 98, 99, 100]);
    expect(entries[1].date.getTime()).toBe(parseDateKey('2026-11-22').getTime());
  });
});

describe('withoutNulls', () => {
  it('iOS 위젯 저장소가 저장하지 못하는 null 값을 뺀다', () => {
    const props = withoutNulls(EMPTY_WIDGET_PROPS);
    expect(Object.values(props)).not.toContain(null);
    expect('days' in props).toBe(false);
  });

  it('null이 아닌 값은 그대로 둔다', () => {
    const props = withoutNulls({ ...EMPTY_WIDGET_PROPS, days: 0 });
    expect(props.days).toBe(0);
    expect(props.daysText).toBe('♥');
  });
});
