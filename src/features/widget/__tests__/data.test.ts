import { parseDateKey } from '@/lib/date';
import type { Pet, TodayTopic } from '@/types';

import {
  buildWidgetProps,
  buildWidgetTimeline,
  EMPTY_WIDGET_PROPS,
  type WidgetSource,
  withoutNulls,
} from '../data';

const pet: Pet = {
  name: '콩떡',
  hatched: true,
  species: 'alcong',
  stage: 'baby',
  hunger: 35,
  affection: 50,
  level: 3,
  exp: 0,
  expToNext: 100,
  careLeft: { feed: 3, pat: 5 },
};

const today = (patch: Partial<TodayTopic['topic']> = {}): TodayTopic => ({
  topic: {
    date: '2026-11-21',
    title: '비 오는 날',
    deadline: 0,
    mine: null,
    partner: null,
    revealed: false,
    ...patch,
  },
  streak: 0,
  week: [],
});

const src = (patch: Partial<WidgetSource> = {}): WidgetSource => ({
  startedAt: '2026-08-17',
  partnerName: '자기',
  pet,
  today: today(),
  images: { pet: 'file:///pet.png', drawing: 'file:///d.png', topic: null },
  ...patch,
});

// 2026-11-21 정오
const ts = parseDateKey('2026-11-21').getTime() + 12 * 60 * 60 * 1000;

describe('위젯 값', () => {
  it('D+N과 잠금화면 문구를 만든다 (Figma: D+97 · 콩떡 잘 지내요)', () => {
    const p = buildWidgetProps(src(), ts);
    expect(p.days).toBe(97);
    expect(p.daysText).toBe('97일');
    expect(p.lockLine).toBe('♥ D+97 · 콩떡 잘 지내요');
    expect(p.petStatus).toBe('콩떡 배고픔 35%');
    expect(p.hungerRatio).toBeCloseTo(0.35);
    expect(p.drawingCaption).toBe('자기의 그림');
  });

  it('배고프면 잠금화면 문구가 바뀐다', () => {
    expect(buildWidgetProps(src({ pet: { ...pet, hunger: 90 } }), ts).lockLine).toBe(
      '♥ D+97 · 콩떡 배고파요',
    );
  });

  it('사귄 날짜가 없으면 하트만', () => {
    const p = buildWidgetProps(src({ startedAt: null }), ts);
    expect(p.days).toBeNull();
    expect(p.daysText).toBe('♥');
    expect(p.lockLine).toBe('♥ 콩떡 잘 지내요');
  });

  it('주제 진행에 따라 상태가 바뀐다', () => {
    const sub = { image: 'x', submittedAt: 1 };
    expect(buildWidgetProps(src(), ts).topicState).toBe('morning');
    const one = buildWidgetProps(src({ today: today({ partner: sub }) }), ts);
    expect(one.topicState).toBe('one');
    expect(one.topicCaption).toBe('자기가 그렸어요');
    expect(buildWidgetProps(src({ today: today({ mine: sub }) }), ts).topicCaption).toBe(
      '자기를 기다려요',
    );
    expect(buildWidgetProps(src({ today: today({ revealed: true }) }), ts).topicState).toBe('both');
    expect(buildWidgetProps(src({ today: null }), ts).topicState).toBe('none');
  });

  it('아침 상태에는 그림을 넣지 않는다', () => {
    const p = buildWidgetProps(
      src({ images: { pet: null, drawing: null, topic: 'file:///t' } }),
      ts,
    );
    expect(p.topicImage).toBeNull();
  });
});

describe('위젯 타임라인', () => {
  it('자정마다 D+N이 하루씩 늘고 주제는 앱에서 확인 상태가 된다', () => {
    const entries = buildWidgetTimeline(src(), ts, 3);
    expect(entries).toHaveLength(4);
    expect(entries.map((e) => e.props.days)).toEqual([97, 98, 99, 100]);
    expect(entries[1].date.getTime()).toBe(parseDateKey('2026-11-22').getTime());
    expect(entries[1].props.topicState).toBe('none');
    expect(entries[0].props.topicState).toBe('morning');
  });
});

describe('withoutNulls', () => {
  it('iOS 위젯 저장소가 저장하지 못하는 null 값을 뺀다', () => {
    const props = withoutNulls(EMPTY_WIDGET_PROPS);
    expect(Object.values(props)).not.toContain(null);
    expect('days' in props).toBe(false);
    expect('drawingImage' in props).toBe(false);
  });

  it('null이 아닌 값은 그대로 둔다', () => {
    const props = withoutNulls({ ...EMPTY_WIDGET_PROPS, days: 0, petImage: 'file:///pet.png' });
    expect(props.days).toBe(0);
    expect(props.petImage).toBe('file:///pet.png');
    expect(props.daysText).toBe('♥');
  });
});
