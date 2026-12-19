/**
 * 꾸밈(스티커·손그림)의 기본 크기와 눌러 보기 상자 계산 (순수 함수).
 * 읽기 화면과 꾸미기 화면이 같은 값을 써서 같은 모양으로 그린다.
 */
import { MAX_PLACEMENTS, type HitBox } from '@/lib/placement';
import type { PageAttachment, PagePlacement } from '@/types';

import { stickerById } from './stickers';

/** 손그림을 처음 붙일 때 페이지 폭 대비 가로 크기 */
export const DRAWING_WIDTH = 0.62;
/** 알 수 없는 스티커(서버에만 있는 새 스티커 등)의 기본 크기 */
const UNKNOWN_STICKER_SIZE = 0.2;

export interface BaseSize {
  w: number;
  h: number;
}

/** 배율 1일 때의 크기 (페이지 픽셀) */
export function placementBase(
  p: Pick<PagePlacement, 'kind' | 'refId'>,
  attachments: readonly Pick<PageAttachment, 'id' | 'aspect'>[],
  pageWidth: number,
): BaseSize {
  if (p.kind === 'sticker') {
    const side = (stickerById(p.refId)?.size ?? UNKNOWN_STICKER_SIZE) * pageWidth;
    return { w: side, h: side };
  }
  const aspect = attachments.find((a) => a.id === p.refId)?.aspect ?? 1;
  const w = DRAWING_WIDTH * pageWidth;
  return { w, h: w / (aspect > 0 ? aspect : 1) };
}

/** 눌러 보기 상자들 (배율과 회전 반영) */
export function buildHitBoxes(
  placements: readonly PagePlacement[],
  attachments: readonly Pick<PageAttachment, 'id' | 'aspect'>[],
  pageWidth: number,
  pageHeight: number,
): HitBox[] {
  return placements.map((p) => {
    const base = placementBase(p, attachments, pageWidth);
    return {
      id: p.id,
      cx: p.x * pageWidth,
      cy: p.y * pageHeight,
      w: base.w * p.scale,
      h: base.h * p.scale,
      rotation: p.rotation,
      z: p.z,
    };
  });
}

/** 새로 붙일 꾸밈의 처음 자리: 페이지 가운데에서 조금씩 어긋나게 (여러 개가 같은 자리에 겹쳐 쌓이지 않게) */
export function initialSpot(existingCount: number): { x: number; y: number; rotation: number } {
  const step = existingCount % 6;
  return {
    x: 0.5 + ((step % 3) - 1) * 0.12,
    y: 0.45 + (Math.floor(step / 3) - 0.5) * 0.14,
    rotation: ((step % 2 ? 1 : -1) * (step + 1) * Math.PI) / 90,
  };
}

/** 이 페이지에 더 붙일 수 있는지 */
export const canAddPlacement = (count: number) => count < MAX_PLACEMENTS;
