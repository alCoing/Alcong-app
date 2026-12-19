/**
 * 수첩 페이지 배치 계산 (순수 함수). 읽기·꾸미기 화면이 같은 페이지 렌더러를 쓰고,
 * 여기서 사진 폴라로이드가 놓일 자리(기울기, 테이프)를 정한다.
 * 좌표는 모두 0~1 (페이지 크기 또는 사진 영역 크기 대비).
 */
import { notebook } from '@/theme';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 페이지 위 영역 (페이지 크기 대비). 왼쪽은 바인딩 구멍 자리를 비운다 */
export const PAGE_REGIONS = {
  title: { x: 0.11, y: 0.035, w: 0.82, h: 0.085 },
  photos: { x: 0.11, y: 0.135, w: 0.82, h: 0.42 },
  places: { x: 0.11, y: 0.575, w: 0.82, h: 0.125 },
  notes: { x: 0.06, y: 0.715, w: 0.88, h: 0.25 },
} as const satisfies Record<string, Rect>;

/** 사진 영역 가로 대비 세로 (화면 비율). 폴라로이드 크기를 픽셀 비율에 맞춰 계산할 때 쓴다 */
export const PHOTO_REGION_ASPECT =
  (PAGE_REGIONS.photos.w * 1) / (PAGE_REGIONS.photos.h * notebook.pageAspect);

/** 폴라로이드 틀의 세로/가로 */
export const FRAME_RATIO = 1.18;

/** 사진 수별 줄 구성 (줄마다 몇 장) */
const ROWS: Record<number, number[]> = {
  1: [1],
  2: [2],
  3: [2, 1],
  4: [2, 2],
  5: [3, 2],
  6: [3, 3],
};

/** 장마다 번갈아 주는 기울기(도). 항상 같은 값이라 다시 열어도 그대로 */
const TILTS = [-3, 2.5, -1.5, 3, -2.5, 1.5] as const;

export interface PhotoSlot {
  /** 사진 영역 안에서의 중심과 틀 크기 (0~1) */
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** 기울기 (도) */
  rotation: number;
  /** 테이프 색 순번 */
  tape: 0 | 1 | 2;
}

/**
 * 사진 `count`장이 들어갈 자리. 줄 단위로 가운데 정렬하고 폴라로이드 비율(1:1.18)을 지킨다.
 * 1~6장을 지원하고, 그 밖의 수는 가까운 값으로 맞춘다 (0이면 빈 배열).
 */
export function photoSlots(count: number, aspect: number = PHOTO_REGION_ASPECT): PhotoSlot[] {
  const n = Math.max(0, Math.min(6, Math.floor(count)));
  if (n === 0) return [];
  const rows = ROWS[n];
  const maxCols = Math.max(...rows);
  const cellW = 1 / maxCols;
  const cellH = 1 / rows.length;
  // 가로 기준 크기와 세로 기준 크기 중 작은 쪽 (여백 8%)
  const w = Math.min(cellW * 0.92, ((cellH * 0.92) / FRAME_RATIO) * aspect);
  const h = (w * FRAME_RATIO) / aspect;

  const slots: PhotoSlot[] = [];
  let index = 0;
  rows.forEach((cols, row) => {
    const offset = ((maxCols - cols) * cellW) / 2;
    for (let c = 0; c < cols; c += 1) {
      slots.push({
        cx: offset + cellW * (c + 0.5),
        cy: cellH * (row + 0.5),
        w,
        h,
        rotation: TILTS[index % TILTS.length],
        tape: (index % 3) as 0 | 1 | 2,
      });
      index += 1;
    }
  });
  return slots;
}

/** 영역(0~1)을 페이지 픽셀로 바꾼다 */
export function regionToPixels(region: Rect, width: number): Rect {
  const height = width * notebook.pageAspect;
  return {
    x: region.x * width,
    y: region.y * height,
    w: region.w * width,
    h: region.h * height,
  };
}
