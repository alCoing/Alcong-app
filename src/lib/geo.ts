/** 지도에 쓰는 좌표·영역 계산 (순수 함수, 지도 SDK에 의존하지 않음) */

export type Coordinate = { latitude: number; longitude: number };

export type Region = Coordinate & { latitudeDelta: number; longitudeDelta: number };

/** 점이 하나뿐이거나 모두 같은 자리일 때 쓰는 최소 확대 폭 (도). 약 400m */
const MIN_DELTA = 0.004;

/** 좌표들을 감싸는 영역. 좌표가 없으면 null */
export function regionForCoordinates(coords: Coordinate[], padding = 0.3): Region | null {
  if (coords.length === 0) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const c of coords) {
    minLat = Math.min(minLat, c.latitude);
    maxLat = Math.max(maxLat, c.latitude);
    minLng = Math.min(minLng, c.longitude);
    maxLng = Math.max(maxLng, c.longitude);
  }
  const scale = 1 + padding * 2;
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * scale, MIN_DELTA),
    longitudeDelta: Math.max((maxLng - minLng) * scale, MIN_DELTA),
  };
}

const EARTH_RADIUS_M = 6371000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** 두 좌표 사이 거리 (미터, 하버사인) */
export function distanceMeters(a: Coordinate, b: Coordinate): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** 이동 경로의 총 거리 (미터) */
export function pathLengthMeters(path: Coordinate[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) total += distanceMeters(path[i - 1], path[i]);
  return total;
}
