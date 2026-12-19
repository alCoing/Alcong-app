/**
 * 머문 곳 감지 (순수 함수). 서버 #27과 같은 규칙: 반경 R m 안에 T분 이상 머무르면 한 곳.
 * 반경·시간은 상수로 두고 인자로 바꿀 수 있습니다.
 */
import { distanceMeters } from '@/lib/geo';

export const STAY_RADIUS_M = 50;
export const STAY_MIN_MS = 10 * 60 * 1000;
/** 한 점만 멀리 찍힌 GPS 튐은 이 횟수까지 이어서 무시 */
const OUTLIER_TOLERANCE = 1;

export interface StayPointInput {
  lat: number;
  lng: number;
  recordedAt: number;
}

export interface DetectedStay {
  lat: number;
  lng: number;
  startedAt: number;
  endedAt: number;
}

const coord = (p: { lat: number; lng: number }) => ({ latitude: p.lat, longitude: p.lng });

/** 시간 순서로 정렬된 포인트에서 머문 곳을 찾는다 */
export function detectStays(
  points: StayPointInput[],
  radiusM = STAY_RADIUS_M,
  minMs = STAY_MIN_MS,
): DetectedStay[] {
  const sorted = [...points].sort((a, b) => a.recordedAt - b.recordedAt);
  const stays: DetectedStay[] = [];
  let i = 0;
  while (i < sorted.length) {
    const anchor = sorted[i];
    // anchor에서 반경 안에 계속 머무는 구간의 끝을 찾는다. 튀는 점은 OUTLIER_TOLERANCE번까지 넘어감
    let end = i;
    let misses = 0;
    for (let j = i + 1; j < sorted.length; j += 1) {
      if (distanceMeters(coord(anchor), coord(sorted[j])) <= radiusM) {
        end = j;
        misses = 0;
      } else {
        misses += 1;
        if (misses > OUTLIER_TOLERANCE) break;
      }
    }
    if (end > i && sorted[end].recordedAt - anchor.recordedAt >= minMs) {
      const group = sorted
        .slice(i, end + 1)
        .filter((p) => distanceMeters(coord(anchor), coord(p)) <= radiusM);
      stays.push({
        lat: group.reduce((s, p) => s + p.lat, 0) / group.length,
        lng: group.reduce((s, p) => s + p.lng, 0) / group.length,
        startedAt: anchor.recordedAt,
        endedAt: sorted[end].recordedAt,
      });
      i = end + 1;
    } else {
      i += 1;
    }
  }
  return stays;
}
