/**
 * 스티커 id 목록. 서버 스티커 카탈로그 시드(Alcong-server #34)의 id가 정해지면 맞춘다.
 * 그림·크기는 `features/notebook/stickers.ts`가 정하고, 여기에는 id만 둬서 목업 저장소도 검증에 쓴다.
 */
export const MASCOT_STICKER_IDS = [
  'mascot-hello',
  'mascot-cheer',
  'mascot-think',
  'mascot-sleep',
  'mascot-worry',
  'mascot-celebrate',
] as const;

export const ICON_STICKER_IDS = [
  'heart',
  'star',
  'flower',
  'tape',
  'bubble',
  'sparkle',
  'cloud',
  'sun',
  'note',
  'clover',
] as const;

export const STICKER_IDS = [...MASCOT_STICKER_IDS, ...ICON_STICKER_IDS] as const;

export type StickerId = (typeof STICKER_IDS)[number];

export const isStickerId = (id: string): id is StickerId =>
  (STICKER_IDS as readonly string[]).includes(id);
