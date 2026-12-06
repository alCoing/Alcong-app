import type { Stroke } from '@/types';

import { appendStroke, clamp01, lastStrokeOf, strokePixelWidth, traceStroke } from '../geometry';

function recorder() {
  const calls: (string | number)[][] = [];
  return {
    calls,
    moveTo: (x: number, y: number) => calls.push(['M', x, y]),
    lineTo: (x: number, y: number) => calls.push(['L', x, y]),
    quadTo: (a: number, b: number, c: number, d: number) => calls.push(['Q', a, b, c, d]),
  };
}

const stroke = (id: string, author: Stroke['author']): Stroke => ({
  id,
  author,
  color: '#000',
  width: 0.01,
  erase: false,
  points: [0, 0],
});

describe('traceStroke', () => {
  it('0~1 좌표를 캔버스 크기로 늘려 중간점 곡선으로 잇는다', () => {
    const p = recorder();
    traceStroke(p, [0, 0, 0.5, 0.5, 1, 0], 200, 100);
    expect(p.calls).toEqual([
      ['M', 0, 0],
      ['Q', 100, 50, 150, 25],
      ['L', 200, 0],
    ]);
  });

  it('점 하나만 찍어도 보이도록 짧은 선을 그린다', () => {
    const p = recorder();
    traceStroke(p, [0.5, 0.5], 100, 100);
    expect(p.calls).toEqual([
      ['M', 50, 50],
      ['L', 50.01, 50],
    ]);
  });

  it('점이 없으면 아무것도 그리지 않는다', () => {
    const p = recorder();
    traceStroke(p, [], 100, 100);
    expect(p.calls).toEqual([]);
  });
});

describe('선 목록', () => {
  it('지우개는 펜보다 넓게 그린다', () => {
    expect(strokePixelWidth({ width: 0.01, erase: false }, 300)).toBeCloseTo(3);
    expect(strokePixelWidth({ width: 0.01, erase: true }, 300)).toBeCloseTo(7.5);
  });

  it('같은 선을 두 번 붙이지 않는다', () => {
    const a = stroke('a', 'me');
    expect(appendStroke([a], a)).toHaveLength(1);
    expect(appendStroke([a], stroke('b', 'partner'))).toHaveLength(2);
  });

  it('실행 취소 대상은 내 마지막 선이다', () => {
    const list = [stroke('a', 'me'), stroke('b', 'me'), stroke('c', 'partner')];
    expect(lastStrokeOf(list, 'me')?.id).toBe('b');
    expect(lastStrokeOf([stroke('c', 'partner')], 'me')).toBeUndefined();
  });

  it('좌표를 0~1로 자른다', () => {
    expect(clamp01(-0.2)).toBe(0);
    expect(clamp01(1.3)).toBe(1);
    expect(clamp01(0.4)).toBe(0.4);
  });
});
