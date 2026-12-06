/**
 * 상대가 그린 그림을 흉내 내는 목업 낙서 (SVG data URI).
 * 실제로는 상대가 올린 이미지 URL이 들어옵니다.
 */
const COLORS = ['#EF6B57', '#5B9BD5', '#6FAE7F', '#F4B942', '#9B6BD1', '#2B2320'];

export const DOODLE_KINDS = ['heart', 'sun', 'flower', 'star', 'cat', 'house'] as const;
export type DoodleKind = (typeof DOODLE_KINDS)[number];

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];

function path(points: [number, number][], close = false) {
  const d = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  return close ? `${d} Z` : d;
}

function circle(cx: number, cy: number, r: number, n = 36): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

const shapes: Record<DoodleKind, (c: string) => string> = {
  heart: (c) => {
    const pts: [number, number][] = [];
    for (let t = 0; t <= Math.PI * 2; t += 0.1) {
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([150 + x * 6, 145 - y * 6]);
    }
    return `<path d="${path(pts, true)}" fill="${c}33" stroke="${c}"/>`;
  },
  sun: (c) => {
    const rays = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      const p = (r: number): [number, number] => [150 + Math.cos(a) * r, 150 + Math.sin(a) * r];
      return `<path d="${path([p(62), p(95)])}" stroke="${c}"/>`;
    }).join('');
    return `<path d="${path(circle(150, 150, 45), true)}" fill="${c}33" stroke="${c}"/>${rays}`;
  },
  flower: (c) => {
    const petals = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return `<path d="${path(circle(150 + Math.cos(a) * 38, 120 + Math.sin(a) * 38, 24), true)}" stroke="${c}"/>`;
    }).join('');
    return `${petals}<path d="${path(circle(150, 120, 16), true)}" fill="${c}55" stroke="${c}"/><path d="M150 160 L150 260" stroke="#6FAE7F"/>`;
  },
  star: (c) => {
    const pts = Array.from({ length: 11 }, (_, i): [number, number] => {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 100 : 42;
      return [150 + Math.cos(a) * r, 155 + Math.sin(a) * r];
    });
    return `<path d="${path(pts, true)}" fill="${c}33" stroke="${c}"/>`;
  },
  cat: (c) =>
    `<path d="${path(circle(150, 165, 70), true)}" stroke="${c}"/>` +
    `<path d="M95 125 L105 70 L140 100 M205 125 L195 70 L160 100" stroke="${c}"/>` +
    `<path d="M125 160 L125 165 M175 160 L175 165 M140 190 Q150 200 160 190" stroke="${c}"/>`,
  house: (c) =>
    `<path d="M70 150 L150 75 L230 150 M90 135 L90 235 L210 235 L210 135" stroke="${c}"/>` +
    `<path d="M135 235 L135 185 L165 185 L165 235" fill="${c}33" stroke="${c}"/>`,
};

export function makeDoodle(kind: DoodleKind = pick(DOODLE_KINDS)): string {
  const color = pick(COLORS);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">` +
    `<rect width="300" height="300" fill="#FFFFFF"/>` +
    `<g fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${shapes[kind](color)}</g>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
