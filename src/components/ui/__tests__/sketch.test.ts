import { roundedRectPoints, seededRandom, sketchRectPath } from '../sketch';

describe('sketch', () => {
  it('같은 seed면 같은 경로가 나온다', () => {
    expect(sketchRectPath(100, 50, 10, 3)).toBe(sketchRectPath(100, 50, 10, 3));
    expect(sketchRectPath(100, 50, 10, 3)).not.toBe(sketchRectPath(100, 50, 10, 4));
  });

  it('난수는 0~1 사이', () => {
    const r = seededRandom(1);
    for (let i = 0; i < 50; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('반지름이 크기보다 커도 점이 영역 안에 있다', () => {
    const pts = roundedRectPoints(40, 20, 999);
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(-0.001);
      expect(p.x).toBeLessThanOrEqual(40.001);
      expect(p.y).toBeGreaterThanOrEqual(-0.001);
      expect(p.y).toBeLessThanOrEqual(20.001);
    }
  });
});
