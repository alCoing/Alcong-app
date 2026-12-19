import { MINUTE } from '@/lib/clock';

/** 세션 시간 앞뒤로 이만큼까지는 데이트 사진으로 받는다 (서버 #29의 "앞뒤 여유") */
export const PHOTO_MARGIN_MS = 30 * MINUTE;

/** 데이트 시간대 + 앞뒤 여유. 진행 중이면 끝은 지금 */
export function photoWindow(startedAt: number, endedAt: number | null, nowMs: number) {
  return { from: startedAt - PHOTO_MARGIN_MS, to: (endedAt ?? nowMs) + PHOTO_MARGIN_MS };
}
