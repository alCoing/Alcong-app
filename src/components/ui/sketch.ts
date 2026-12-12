/** 손으로 그린 듯 살짝 흔들리는 테두리 경로를 만드는 순수 함수들 (SketchBorder가 사용) */

type Point = { x: number; y: number };

/** 같은 seed면 같은 값이 나오는 간단한 난수 (mulberry32) */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 둥근 사각형 둘레를 step 간격으로 훑은 점들 (시계 방향, 위쪽 변 왼쪽부터) */
export function roundedRectPoints(w: number, h: number, radius: number, step = 14): Point[] {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const pts: Point[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      pts.push({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t });
    }
  };
  const arc = (cx: number, cy: number, from: number) => {
    const n = Math.max(2, Math.round(((Math.PI / 2) * r) / step) + 1);
    for (let i = 0; i < n; i++) {
      const a = from + ((Math.PI / 2) * i) / n;
      pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
  };
  line(r, 0, w - r, 0);
  arc(w - r, r, -Math.PI / 2);
  line(w, r, w, h - r);
  arc(w - r, h - r, 0);
  line(w - r, h, r, h);
  arc(r, h - r, Math.PI / 2);
  line(0, h - r, 0, r);
  arc(r, r, Math.PI);
  return pts;
}

/**
 * 점들을 살짝 흔들어 부드러운 곡선으로 잇는 SVG path.
 * jitter는 점이 움직이는 최대 거리(px). 시작점이 살짝 어긋난 채 끝나서 "펜을 떼는 느낌"이 납니다.
 */
export function sketchRectPath(
  w: number,
  h: number,
  radius: number,
  seed: number,
  jitter = 0.9,
): string {
  const rand = seededRandom(seed);
  const pts = roundedRectPoints(w, h, radius).map((p) => ({
    x: p.x + (rand() * 2 - 1) * jitter,
    y: p.y + (rand() * 2 - 1) * jitter,
  }));
  if (pts.length < 3) return '';
  const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const f = (n: number) => n.toFixed(1);
  const start = mid(pts[pts.length - 1], pts[0]);
  let d = `M${f(start.x)} ${f(start.y)}`;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % pts.length]);
    d += `Q${f(p.x)} ${f(p.y)} ${f(m.x)} ${f(m.y)}`;
  }
  // 끝을 시작점에서 살짝 비껴 마무리
  const over = pts[1];
  return `${d}L${f(over.x)} ${f(over.y)}`;
}
