import {
  MAX_PLACEMENTS,
  MAX_SCALE,
  MIN_SCALE,
  addPlacement,
  applyGesture,
  bringToFront,
  clampTransform,
  hitTest,
  normalizeAngle,
  placementFrame,
  removePlacement,
  sanitizePlacements,
  sortByZ,
  updatePlacement,
} from '../placement';
import type { PagePlacement } from '@/types';

const sticker = (id: string, z: number, over: Partial<PagePlacement> = {}): PagePlacement => ({
  id,
  kind: 'sticker',
  refId: 'heart',
  x: 0.5,
  y: 0.5,
  rotation: 0,
  scale: 1,
  z,
  ...over,
});

describe('각도·한계', () => {
  it('각도를 (-π, π]로 맞춘다', () => {
    expect(normalizeAngle(Math.PI * 3)).toBeCloseTo(Math.PI);
    expect(normalizeAngle(-Math.PI * 1.5)).toBeCloseTo(Math.PI / 2);
    expect(normalizeAngle(0.3)).toBeCloseTo(0.3);
  });

  it('위치는 페이지 안, 배율은 한계 안', () => {
    const t = clampTransform({ x: -0.2, y: 1.4, rotation: 0, scale: 10 });
    expect(t).toMatchObject({ x: 0, y: 1, scale: MAX_SCALE });
    expect(clampTransform({ x: 0.5, y: 0.5, rotation: 0, scale: 0.01 }).scale).toBe(MIN_SCALE);
  });
});

describe('제스처 적용', () => {
  const start = { x: 0.5, y: 0.5, rotation: 0, scale: 1 };

  it('이동은 더하고 배율은 곱하고 회전은 더한다', () => {
    const t = applyGesture(start, { dx: 0.1, dy: -0.2, scale: 1.5, rotation: 0.5 });
    expect(t.x).toBeCloseTo(0.6);
    expect(t.y).toBeCloseTo(0.3);
    expect(t.scale).toBeCloseTo(1.5);
    expect(t.rotation).toBeCloseTo(0.5);
  });

  it('페이지 밖으로 끌어도 가장자리에서 멈추고, 배율은 한계 안', () => {
    const t = applyGesture(start, { dx: 2, dy: -2, scale: 100, rotation: 0 });
    expect(t).toMatchObject({ x: 1, y: 0, scale: MAX_SCALE });
    expect(applyGesture(start, { dx: 0, dy: 0, scale: 0.001, rotation: 0 }).scale).toBe(MIN_SCALE);
  });
});

describe('z 순서', () => {
  it('z 순으로 정렬하고, 같으면 목록 순서', () => {
    const list = [sticker('a', 2), sticker('b', 0), sticker('c', 0)];
    expect(sortByZ(list).map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });

  it('앞으로 가져오면 맨 위가 되고 z가 0부터 다시 매겨진다', () => {
    const list = [sticker('a', 0), sticker('b', 1), sticker('c', 2)];
    const out = bringToFront(list, 'a');
    expect(sortByZ(out).map((p) => p.id)).toEqual(['b', 'c', 'a']);
    expect(out.map((p) => p.z).sort()).toEqual([0, 1, 2]);
    expect(bringToFront(list, 'nope')).toHaveLength(3);
  });

  it('삭제하면 z가 이어진다', () => {
    const out = removePlacement([sticker('a', 0), sticker('b', 5), sticker('c', 9)], 'b');
    expect(out.map((p) => [p.id, p.z])).toEqual([
      ['a', 0],
      ['c', 1],
    ]);
  });

  it('새 꾸밈은 맨 위에 붙고, 한도에 닿으면 더 못 붙인다', () => {
    const one = addPlacement([sticker('a', 3)], { ...sticker('b', 0), z: undefined } as never);
    expect(one.find((p) => p.id === 'b')?.z).toBe(4);
    const full = Array.from({ length: MAX_PLACEMENTS }, (_, i) => sticker(`s${i}`, i));
    expect(addPlacement(full, sticker('x', 0))).toHaveLength(MAX_PLACEMENTS);
  });

  it('한 개의 변환만 바꾼다', () => {
    const out = updatePlacement([sticker('a', 0), sticker('b', 1)], 'b', {
      x: 2,
      y: 0.2,
      rotation: 0,
      scale: 1,
    });
    expect(out[0].x).toBe(0.5);
    expect(out[1]).toMatchObject({ x: 1, y: 0.2 });
  });
});

describe('저장 전 정리', () => {
  it('모르는 스티커, 없는 그림, 중복 id를 버린다', () => {
    const list = [
      sticker('a', 0),
      sticker('b', 1, { refId: 'unknown' }),
      sticker('c', 2, { kind: 'drawing', refId: 'att-1' }),
      sticker('d', 3, { kind: 'drawing', refId: 'att-missing' }),
      sticker('a', 4),
    ];
    const out = sanitizePlacements(list, new Set(['att-1']));
    expect(out.map((p) => p.id)).toEqual(['a', 'c']);
    expect(out.map((p) => p.z)).toEqual([0, 1]);
  });

  it('값은 한계 안으로, 한도를 넘으면 위쪽 것을 남긴다', () => {
    const list = Array.from({ length: MAX_PLACEMENTS + 3 }, (_, i) =>
      sticker(`s${i}`, i, { x: 5 }),
    );
    const out = sanitizePlacements(list, new Set());
    expect(out).toHaveLength(MAX_PLACEMENTS);
    expect(out[0].id).toBe('s3');
    expect(out.every((p) => p.x === 1)).toBe(true);
  });
});

describe('화면 배치', () => {
  it('중심 좌표에서 기본 크기의 절반을 빼 왼쪽 위를 구한다', () => {
    const f = placementFrame({ x: 0.5, y: 0.25, rotation: 1, scale: 2 }, 400, 568, 80, 60);
    expect(f).toMatchObject({ left: 160, top: 112, width: 80, height: 60, rotation: 1, scale: 2 });
  });
});

describe('누른 꾸밈 찾기', () => {
  const box = (id: string, z: number, over = {}) => ({
    id,
    cx: 100,
    cy: 100,
    w: 80,
    h: 40,
    rotation: 0,
    z,
    ...over,
  });

  it('겹치면 위에 있는 것', () => {
    expect(hitTest([box('a', 0), box('b', 1)], 100, 100)).toBe('b');
  });

  it('밖이면 null', () => {
    expect(hitTest([box('a', 0)], 10, 10)).toBeNull();
    expect(hitTest([], 100, 100)).toBeNull();
  });

  it('회전한 상자는 회전한 모양대로 맞는다', () => {
    // 가로로 긴 상자를 90도 돌리면 세로로 길어진다
    const rotated = box('a', 0, { rotation: Math.PI / 2 });
    expect(hitTest([rotated], 100, 130)).toBe('a');
    expect(hitTest([rotated], 130, 100)).toBeNull();
  });
});
