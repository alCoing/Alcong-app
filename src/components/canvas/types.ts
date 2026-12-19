/** 손그림 캔버스가 다루는 선 하나 */
export interface Stroke {
  id: string;
  color: string;
  /** 캔버스 너비 대비 굵기 */
  width: number;
  erase: boolean;
  /** [x0, y0, x1, y1, ...] 0~1로 정규화한 좌표 */
  points: number[];
}
