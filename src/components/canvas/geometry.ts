/**
 * 선 좌표 계산. Skia를 직접 부르지 않아서 테스트할 수 있습니다.
 * `traceStroke`는 UI 스레드(그리는 중인 선)와 JS 스레드 양쪽에서 씁니다.
 */
import type { Stroke } from '@/types';

import { ERASER_SCALE } from './constants';

/** moveTo, lineTo, quadTo만 있으면 되는 경로 (SkPath가 만족) */
export interface PathSink {
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  quadTo(x1: number, y1: number, x2: number, y2: number): unknown;
}

/**
 * 0~1 좌표 [x0, y0, x1, y1, ...]를 부드러운 곡선으로 그림.
 * 점과 점 사이 중간점을 이어 그리고, 실제 점은 제어점으로 씁니다.
 */
export function traceStroke(path: PathSink, points: readonly number[], w: number, h: number) {
  'worklet';
  const n = Math.floor(points.length / 2);
  if (n === 0) return;
  const x0 = points[0] * w;
  const y0 = points[1] * h;
  path.moveTo(x0, y0);
  if (n === 1) {
    // 한 번 찍은 점도 보이도록 아주 짧은 선
    path.lineTo(x0 + 0.01, y0);
    return;
  }
  for (let i = 1; i < n - 1; i++) {
    const cx = points[i * 2] * w;
    const cy = points[i * 2 + 1] * h;
    const nx = points[(i + 1) * 2] * w;
    const ny = points[(i + 1) * 2 + 1] * h;
    path.quadTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2);
  }
  path.lineTo(points[(n - 1) * 2] * w, points[(n - 1) * 2 + 1] * h);
}

/** 실제 그릴 굵기(px) */
export function strokePixelWidth(stroke: Pick<Stroke, 'width' | 'erase'>, canvasWidth: number) {
  'worklet';
  return stroke.width * canvasWidth * (stroke.erase ? ERASER_SCALE : 1);
}

/** 0~1 밖으로 나간 좌표를 잘라냄 */
export function clamp01(v: number) {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** 같은 id가 이미 있으면 그대로, 없으면 뒤에 붙임 */
export function appendStroke(strokes: readonly Stroke[], stroke: Stroke): Stroke[] {
  if (strokes.some((s) => s.id === stroke.id)) return [...strokes];
  return [...strokes, stroke];
}

/** 실행 취소할 내 마지막 선 */
export function lastStrokeOf(strokes: readonly Stroke[], author: Stroke['author']) {
  for (let i = strokes.length - 1; i >= 0; i--) {
    if (strokes[i].author === author) return strokes[i];
  }
  return undefined;
}
