/**
 * 수첩 페이지 꾸밈(스티커·손그림) 배치 계산. 순수 함수만 둡니다.
 * 좌표는 페이지 크기 대비 0~1(꾸밈의 중심), 회전은 라디안, 크기는 기본 크기 대비 배율, z가 클수록 위.
 * 제스처 중 UI 스레드(worklet)에서도 부르므로 `'worklet'`을 붙였습니다.
 */
import { isStickerId } from '@/lib/stickerIds';
import type { PagePlacement } from '@/types';

export const MIN_SCALE = 0.4;
export const MAX_SCALE = 3;
/** 한 페이지에 붙일 수 있는 꾸밈 수 */
export const MAX_PLACEMENTS = 30;

export function clamp(v: number, lo: number, hi: number): number {
  'worklet';
  return Math.min(Math.max(v, lo), hi);
}

/** 각도를 (-π, π]로 */
export function normalizeAngle(rad: number): number {
  'worklet';
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a > Math.PI) a -= twoPi;
  else if (a <= -Math.PI) a += twoPi;
  return a;
}

export type Transform = Pick<PagePlacement, 'x' | 'y' | 'rotation' | 'scale'>;

/** 위치는 페이지 안, 배율은 한계 안으로, 각도는 정규화 */
export function clampTransform(t: Transform): Transform {
  'worklet';
  return {
    x: clamp(t.x, 0, 1),
    y: clamp(t.y, 0, 1),
    rotation: normalizeAngle(t.rotation),
    scale: clamp(t.scale, MIN_SCALE, MAX_SCALE),
  };
}

/**
 * 제스처로 바뀐 값을 시작 값에 얹는다.
 * `dx`·`dy`는 페이지 크기 대비 이동량, `scale`은 곱하는 배율, `rotation`은 더하는 각도.
 */
export function applyGesture(
  start: Transform,
  delta: { dx: number; dy: number; scale: number; rotation: number },
): Transform {
  'worklet';
  return clampTransform({
    x: start.x + delta.dx,
    y: start.y + delta.dy,
    rotation: start.rotation + delta.rotation,
    scale: start.scale * delta.scale,
  });
}

/** z 순서대로 (아래가 먼저). 같으면 목록 순서 */
export function sortByZ<T extends Pick<PagePlacement, 'z'>>(list: readonly T[]): T[] {
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.z - b.p.z || a.i - b.i)
    .map((e) => e.p);
}

/** z를 0, 1, 2…로 다시 매긴다 (순서는 그대로) */
export function normalizeZ(list: readonly PagePlacement[]): PagePlacement[] {
  return sortByZ(list).map((p, z) => ({ ...p, z }));
}

/** 가장 위로 */
export function bringToFront(list: readonly PagePlacement[], id: string): PagePlacement[] {
  const sorted = sortByZ(list);
  const target = sorted.find((p) => p.id === id);
  if (!target) return [...list];
  return [...sorted.filter((p) => p.id !== id), target].map((p, z) => ({ ...p, z }));
}

export function removePlacement(list: readonly PagePlacement[], id: string): PagePlacement[] {
  return normalizeZ(list.filter((p) => p.id !== id));
}

/** 맨 위에 새 꾸밈을 더한다. 한도(`MAX_PLACEMENTS`)에 닿았으면 그대로 */
export function addPlacement(
  list: readonly PagePlacement[],
  input: Omit<PagePlacement, 'z'>,
): PagePlacement[] {
  if (list.length >= MAX_PLACEMENTS) return [...list];
  const top = list.reduce((m, p) => Math.max(m, p.z), -1);
  return [...list, { ...input, ...clampTransform(input), z: top + 1 }];
}

/** 한 개의 값만 바꾼다 (제스처가 끝났을 때 저장) */
export function updatePlacement(
  list: readonly PagePlacement[],
  id: string,
  t: Transform,
): PagePlacement[] {
  const c = clampTransform(t);
  return list.map((p) => (p.id === id ? { ...p, ...c } : p));
}

/**
 * 저장 전에 정리: 모르는 스티커·없는 그림 첨부를 가리키는 것과 중복 id를 버리고,
 * 값은 한계 안으로, z는 0부터 다시 매기고, 한도를 넘으면 위쪽 것을 남긴다.
 */
export function sanitizePlacements(
  list: readonly PagePlacement[],
  drawingIds: ReadonlySet<string>,
): PagePlacement[] {
  const seen = new Set<string>();
  const valid = list.filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return p.kind === 'sticker' ? isStickerId(p.refId) : drawingIds.has(p.refId);
  });
  const clamped = valid.map((p) => ({ ...p, ...clampTransform(p) }));
  return normalizeZ(clamped)
    .slice(-MAX_PLACEMENTS)
    .map((p, z) => ({ ...p, z }));
}

/** 화면에 놓을 때의 위치·크기·회전 (페이지 픽셀). 중심을 기준으로 회전·확대한다 */
export function placementFrame(
  t: Transform,
  pageWidth: number,
  pageHeight: number,
  baseWidth: number,
  baseHeight: number,
) {
  'worklet';
  return {
    left: t.x * pageWidth - baseWidth / 2,
    top: t.y * pageHeight - baseHeight / 2,
    width: baseWidth,
    height: baseHeight,
    rotation: t.rotation,
    scale: t.scale,
  };
}

/** 눌렀을 때 맞는지 보는 상자 (페이지 픽셀, 배율 반영) */
export interface HitBox {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotation: number;
  z: number;
}

/** 점이 회전한 상자 안인지 */
export function pointInBox(box: HitBox, px: number, py: number): boolean {
  'worklet';
  const dx = px - box.cx;
  const dy = py - box.cy;
  const cos = Math.cos(-box.rotation);
  const sin = Math.sin(-box.rotation);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= box.w / 2 && Math.abs(ly) <= box.h / 2;
}

/** 점 아래 가장 위에 있는 꾸밈의 id. 없으면 null */
export function hitTest(boxes: readonly HitBox[], px: number, py: number): string | null {
  'worklet';
  let best: HitBox | null = null;
  for (let i = 0; i < boxes.length; i += 1) {
    const b = boxes[i];
    if (pointInBox(b, px, py) && (best === null || b.z >= best.z)) best = b;
  }
  return best ? best.id : null;
}
