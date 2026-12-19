import { MAX_PLACEMENTS } from '@/lib/placement';
import type { PagePlacement } from '@/types';

import { buildHitBoxes, canAddPlacement, initialSpot, placementBase } from '../decor';
import { STICKERS, stickerById } from '../stickers';

const p = (over: Partial<PagePlacement> = {}): PagePlacement => ({
  id: 'a',
  kind: 'sticker',
  refId: 'heart',
  x: 0.5,
  y: 0.5,
  rotation: 0,
  scale: 1,
  z: 0,
  ...over,
});

describe('스티커 세트', () => {
  it('알콩이 6종 + 그림 스티커 10종', () => {
    expect(STICKERS.filter((s) => s.kind === 'mascot')).toHaveLength(6);
    expect(STICKERS.filter((s) => s.kind === 'icon')).toHaveLength(10);
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(16);
    expect(stickerById('mascot-cheer')).toMatchObject({ kind: 'mascot', pose: 'cheer' });
    expect(stickerById('nope')).toBeUndefined();
  });
});

describe('placementBase', () => {
  it('알콩이는 그림 스티커보다 크다', () => {
    const mascot = placementBase({ kind: 'sticker', refId: 'mascot-hello' }, [], 400);
    const heart = placementBase({ kind: 'sticker', refId: 'heart' }, [], 400);
    expect(mascot.w).toBeGreaterThan(heart.w);
    expect(heart.w).toBe(heart.h);
  });

  it('손그림은 첨부의 가로세로 비율을 따른다', () => {
    const base = placementBase({ kind: 'drawing', refId: 'att' }, [{ id: 'att', aspect: 2 }], 400);
    expect(base.w / base.h).toBeCloseTo(2);
  });

  it('첨부를 못 찾으면 정사각형', () => {
    const base = placementBase({ kind: 'drawing', refId: 'x' }, [], 400);
    expect(base.w).toBe(base.h);
  });
});

describe('buildHitBoxes', () => {
  it('중심은 페이지 픽셀, 크기는 배율 반영', () => {
    const [box] = buildHitBoxes([p({ x: 0.25, y: 0.5, scale: 2, rotation: 0.3 })], [], 400, 568);
    const base = placementBase({ kind: 'sticker', refId: 'heart' }, [], 400);
    expect(box).toMatchObject({ id: 'a', cx: 100, cy: 284, rotation: 0.3 });
    expect(box.w).toBeCloseTo(base.w * 2);
  });
});

describe('initialSpot / canAddPlacement', () => {
  it('가운데 근처에서 조금씩 다른 자리', () => {
    const spots = Array.from({ length: 6 }, (_, i) => initialSpot(i));
    expect(new Set(spots.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`)).size).toBe(6);
    for (const s of spots) {
      expect(s.x).toBeGreaterThan(0.2);
      expect(s.x).toBeLessThan(0.8);
    }
  });

  it('한도에 닿으면 더 못 붙인다', () => {
    expect(canAddPlacement(MAX_PLACEMENTS - 1)).toBe(true);
    expect(canAddPlacement(MAX_PLACEMENTS)).toBe(false);
  });
});
