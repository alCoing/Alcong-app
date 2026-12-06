/** 펜 색 (Figma Palette 138:493) */
export const PEN_COLORS = [
  '#23252B',
  '#EB6B5B',
  '#F2B84B',
  '#6FAE7A',
  '#5B95D6',
  '#9B6FD6',
  '#FFFFFF',
] as const;

/** 펜 굵기 — 캔버스 너비 대비 (Figma 362px 캔버스에서 3, 6, 10) */
export const PEN_WIDTHS = [
  { value: 0.008, dot: 6, label: '가늘게' },
  { value: 0.016, dot: 10, label: '보통' },
  { value: 0.028, dot: 14, label: '굵게' },
] as const;

/** 지우개는 펜보다 넓게 */
export const ERASER_SCALE = 2.5;

/** 모눈 간격 (Figma 20px) */
export const GRID_SIZE = 20;

/** 그리는 중인 선을 묶어 보내는 간격 (명세서 30~50ms) */
export const CHUNK_MS = 40;

/** 너무 가까운 점은 버림 (캔버스 너비 대비) */
export const MIN_POINT_GAP = 0.002;

export type Pen = { color: string; width: number; erase: boolean };
