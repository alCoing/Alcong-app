import { fillTemplate, GUIDES, resolveGuide, type GuideKey } from '../messages';
import {
  EMPTY_RECORD,
  recordDismissed,
  recordShown,
  shouldShow,
  type GuideState,
} from '../visibility';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('shouldShow — 안내 노출 규칙', () => {
  it('always는 기록이 없어도 있어도 보여 준다', () => {
    expect(shouldShow('error.generic', {}, at(2026, 9, 1))).toBe(true);
    const state = recordShown({}, 'error.generic', at(2026, 9, 1));
    expect(shouldShow('error.generic', state, at(2026, 9, 1))).toBe(true);
  });

  it('once는 한 번 보여 주면 다시 안 보인다', () => {
    expect(shouldShow('tip.firstDate', {}, at(2026, 9, 1))).toBe(true);
    const state = recordShown({}, 'tip.firstDate', at(2026, 9, 1));
    expect(shouldShow('tip.firstDate', state, at(2026, 9, 30))).toBe(false);
  });

  it('daily는 같은 날엔 안 보이고 다음 날 다시 보인다', () => {
    const state = recordShown({}, 'home.greeting', at(2026, 9, 1, 9));
    expect(shouldShow('home.greeting', state, at(2026, 9, 1, 23))).toBe(false);
    expect(shouldShow('home.greeting', state, at(2026, 9, 2, 0))).toBe(true);
  });

  it('다시 보지 않기를 누르면 어떤 규칙이든 안 보인다', () => {
    const state = recordDismissed({}, 'error.generic');
    expect(shouldShow('error.generic', state, at(2026, 9, 1))).toBe(false);
  });

  it('기록하면 횟수가 늘고 다른 안내는 건드리지 않는다', () => {
    const a = recordShown({}, 'tip.firstDate', 1);
    const b: GuideState = recordShown(a, 'tip.firstDate', 2);
    expect(b['tip.firstDate']).toEqual({ ...EMPTY_RECORD, shownCount: 2, lastShownAt: 2 });
    expect(b['home.greeting']).toBeUndefined();
  });
});

describe('안내 카탈로그', () => {
  const keys = Object.keys(GUIDES) as GuideKey[];

  it.each(keys)('%s: 문구가 비어 있지 않다', (key) => {
    for (const hour of [3, 8, 13, 19, 23]) {
      expect(
        resolveGuide(
          key,
          { name: '민지', partner: '준호', days: 10, place: '카페', event: '100일' },
          hour,
        ).text.length,
      ).toBeGreaterThan(0);
    }
  });

  it('값을 모두 주면 치환되지 않은 {…}가 남지 않는다', () => {
    const vars = { name: '민지', partner: '준호', days: 10, place: '카페', event: '100일' };
    for (const key of keys) {
      expect(resolveGuide(key, vars, 9).text).not.toMatch(/[{}]/);
    }
  });

  it('홈 인사는 시간대에 따라 다르다', () => {
    const vars = { name: '민지', days: 100 };
    const texts = [8, 13, 19, 23].map((h) => resolveGuide('home.greeting', vars, h).text);
    expect(new Set(texts).size).toBe(4);
    expect(texts[0]).toContain('민지');
    expect(texts[1]).toContain('100일째');
  });

  it('fillTemplate은 비어 있는 값을 지우고 공백을 정리한다', () => {
    expect(fillTemplate('{name}, 안녕!', { name: '민지' })).toBe('민지, 안녕!');
    expect(fillTemplate('{name}, 안녕!', {})).toBe(', 안녕!');
  });
});
