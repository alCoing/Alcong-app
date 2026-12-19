/**
 * 손그림을 PNG로 바꾸기 (수첩 꾸미기 저장, 갤러리 저장 등).
 * 화면을 찍지 않고 선 데이터로 다시 그려서, 모눈이 들어가지 않습니다.
 */
import {
  BlendMode,
  ImageFormat,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkSurface,
} from '@shopify/react-native-skia';

import type { Stroke } from './types';

import { strokePixelWidth, traceStroke } from './geometry';

const PNG_PREFIX = 'data:image/png;base64,';

function snapshot(surface: SkSurface): string {
  surface.flush();
  return surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG);
}

function makeSurface(width: number, height: number): SkSurface {
  const surface = Skia.Surface.Make(Math.round(width), Math.round(height));
  if (!surface) throw new Error('이미지를 만들 수 없어요');
  return surface;
}

/**
 * 선들을 흰 바탕 PNG data URI로 그림.
 * `width`×`height`는 캔버스 화면 크기, `scale`배로 크게 뽑습니다.
 * `background`를 `null`로 주면 바탕 없이(투명) 선만 뽑습니다 (수첩에 붙이는 손그림).
 */
export function renderStrokesToPng(
  strokes: readonly Stroke[],
  width: number,
  height: number,
  scale = 2,
  background: string | null = '#FFFFFF',
): string {
  const w = width * scale;
  const h = height * scale;
  const surface = makeSurface(w, h);
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color(background ?? '#00000000'));

  // 지우개가 흰 바탕까지 지우지 않도록 선만 따로 한 겹에 그림
  canvas.saveLayer();
  for (const stroke of strokes) {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    paint.setStrokeWidth(strokePixelWidth(stroke, w));
    paint.setColor(Skia.Color(stroke.color));
    if (stroke.erase) paint.setBlendMode(BlendMode.Clear);
    const path = Skia.PathBuilder.Make();
    traceStroke(path, stroke.points, w, h);
    canvas.drawPath(path.build(), paint);
  }
  canvas.restore();

  return PNG_PREFIX + snapshot(surface);
}
