/**
 * 그림을 PNG로 바꾸기 (보내기, 갤러리 저장).
 * 화면을 찍지 않고 선 데이터로 다시 그려서, 모눈과 상대 펜 표시가 들어가지 않습니다.
 */
import {
  BlendMode,
  ImageFormat,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkCanvas,
  type SkSurface,
} from '@shopify/react-native-skia';

import type { Stroke } from '@/types';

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
 */
export function renderStrokesToPng(
  strokes: readonly Stroke[],
  width: number,
  height: number,
  scale = 2,
): string {
  const w = width * scale;
  const h = height * scale;
  const surface = makeSurface(w, h);
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#FFFFFF'));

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

/** 그림 한 장을 (x, y)부터 size×size 칸 안에 비율을 지켜 가운데 맞춰 그림 */
function drawImageInto(canvas: SkCanvas, image: string, x: number, y: number, size: number) {
  const svgMatch = /^data:image\/svg\+xml(;utf8|;charset=utf-8)?,(.*)$/s.exec(image);
  if (svgMatch) {
    const svg = Skia.SVG.MakeFromString(decodeURIComponent(svgMatch[2]));
    if (!svg) throw new Error('그림을 읽지 못했어요');
    canvas.save();
    canvas.translate(x, y);
    canvas.drawSvg(svg, size, size);
    canvas.restore();
    return;
  }

  const base64 = /^data:image\/(png|jpeg);base64,(.*)$/s.exec(image)?.[2];
  if (base64) {
    const img = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(base64));
    if (!img) throw new Error('그림을 읽지 못했어요');
    const w = img.width();
    const h = img.height();
    const scale = Math.min(size / w, size / h);
    const dw = w * scale;
    const dh = h * scale;
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    canvas.drawImageRect(
      img,
      Skia.XYWHRect(0, 0, w, h),
      Skia.XYWHRect(x + (size - dw) / 2, y + (size - dh) / 2, dw, dh),
      paint,
    );
    return;
  }

  // 서버 URL은 서버 연동 단계에서 내려받아 그림
  throw new Error('저장할 수 없는 그림이에요');
}

/**
 * 그림 주소를 PNG base64로 (갤러리 저장용).
 * PNG data URI는 그대로, 나머지(목업 SVG 낙서 등)는 흰 바탕에 다시 그립니다.
 */
export function imageToPngBase64(image: string, size = 900): string {
  if (image.startsWith(PNG_PREFIX)) return image.slice(PNG_PREFIX.length);
  return combineImagesToPngBase64([image], size);
}

/**
 * 여러 그림을 가로로 나란히 한 장으로 (오늘의 주제 "한 장으로 합쳐 저장").
 * 칸마다 `size`×`size`, 바깥과 사이 여백은 size의 6%.
 */
export function combineImagesToPngBase64(images: readonly string[], size = 900): string {
  if (images.length === 0) throw new Error('저장할 그림이 없어요');
  const gap = images.length > 1 ? Math.round(size * 0.06) : 0;
  const width = gap + images.length * (size + gap);
  const height = size + gap * 2;
  const surface = makeSurface(width, height);
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#FFFFFF'));
  images.forEach((image, i) => drawImageInto(canvas, image, gap + i * (size + gap), gap, size));
  return snapshot(surface);
}
