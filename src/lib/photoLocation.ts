import { MINUTE } from '@/lib/clock';

export interface TimedPoint {
  lat: number;
  lng: number;
  recordedAt: number;
}

/** 촬영 시각이 경로 끝점에서 이만큼 넘게 떨어져 있으면 위치를 모른다고 본다 */
export const PHOTO_LOCATION_TOLERANCE_MS = 10 * MINUTE;
/** 앞뒤 두 점 사이가 이보다 벌어져 있으면(기록이 끊겼을 수 있음) 사이를 잇지 않고 가까운 점만 쓴다 */
export const PHOTO_LOCATION_MAX_GAP_MS = 20 * MINUTE;

/**
 * 위치 정보가 없는 사진의 위치를 내 이동 경로에서 추정한다.
 * - 촬영 시각 앞뒤 두 점이 있고 간격이 좁으면 시간 비율로 보간한다.
 * - 간격이 넓거나 한쪽만 있으면 가장 가까운 점을 쓰되, 허용 오차를 넘으면 null.
 * 점이 시간순이 아니어도 된다.
 */
export function estimatePhotoLocation(
  points: readonly TimedPoint[],
  takenAt: number,
  { toleranceMs = PHOTO_LOCATION_TOLERANCE_MS, maxGapMs = PHOTO_LOCATION_MAX_GAP_MS } = {},
): { lat: number; lng: number } | null {
  let prev: TimedPoint | null = null;
  let next: TimedPoint | null = null;
  for (const p of points) {
    if (p.recordedAt <= takenAt && (!prev || p.recordedAt > prev.recordedAt)) prev = p;
    if (p.recordedAt >= takenAt && (!next || p.recordedAt < next.recordedAt)) next = p;
  }

  if (prev && next && prev !== next) {
    const gap = next.recordedAt - prev.recordedAt;
    if (gap <= maxGapMs) {
      const t = (takenAt - prev.recordedAt) / gap;
      return {
        lat: prev.lat + (next.lat - prev.lat) * t,
        lng: prev.lng + (next.lng - prev.lng) * t,
      };
    }
  }

  let best: TimedPoint | null = null;
  for (const c of [prev, next]) {
    if (c && (!best || Math.abs(c.recordedAt - takenAt) < Math.abs(best.recordedAt - takenAt))) {
      best = c;
    }
  }
  if (!best || Math.abs(best.recordedAt - takenAt) > toleranceMs) return null;
  return { lat: best.lat, lng: best.lng };
}
