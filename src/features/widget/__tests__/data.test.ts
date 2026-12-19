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
  recent: null,
  activeStartedAt: null,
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

describe('최근 데이트·진행 중', () => {
  it('최근 데이트가 없으면 빈 문자열', () => {
    const p = buildWidgetProps(src(), ts);
    expect(p.recentDay).toBe('');
    expect(p.recentMeta).toBe('');
    expect(p.recentPlaces).toBe('');
    expect(p.activeLine).toBe('');
  });

  it('최근 데이트의 날짜·거리·머문 곳(최대 3개)을 글로 만든다', () => {
    const p = buildWidgetProps(
      src({
        recent: {
          startedAt: ts - 24 * 60 * 60 * 1000,
          distanceM: 3200,
          durationSec: 2 * 3600 + 600,
          placeNames: ['성수', '서울숲', '연남', '홍대'],
        },
      }),
      ts,
    );
    expect(p.recentDay).toContain('26.11.20');
    expect(p.recentMeta).toBe('3.2km · 2시간 10분');
    expect(p.recentPlaces).toBe('성수 · 서울숲 · 연남');
  });

  it('진행 중이면 시작 시각을 적는다', () => {
    const p = buildWidgetProps(src({ activeStartedAt: ts }), ts);
    expect(p.activeLine).toMatch(/^데이트 중 · .+ 시작$/);
  });

  it('null이 하나도 없어 iOS 위젯에 그대로 넘길 수 있다 (days 제외)', () => {
    const p = withoutNulls(buildWidgetProps(src({ startedAt: null }), ts));
    expect(Object.values(p)).not.toContain(null);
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
