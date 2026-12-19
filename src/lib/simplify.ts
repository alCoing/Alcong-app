/** 경로 단순화 (Douglas-Peucker). 지도에 그릴 점 수를 줄입니다. 서버 #26의 규칙과 같게 맞춥니다 */
import { distanceMeters, type Coordinate } from '@/lib/geo';

/** 한 점(p)에서 선분 a-b까지의 거리 (미터). 가까운 거리라 평면(등장방형)으로 근사합니다 */
function distanceToSegment(p: Coordinate, a: Coordinate, b: Coordinate): number {
  const cosLat = Math.cos((a.latitude * Math.PI) / 180);
  const toXY = (c: Coordinate) => ({
    x: (c.longitude - a.longitude) * cosLat * 111320,
    y: (c.latitude - a.latitude) * 110540,
  });
  const P = toXY(p);
  const B = toXY(b);
  const len2 = B.x * B.x + B.y * B.y;
  if (len2 === 0) return distanceMeters(p, a);
  const t = Math.max(0, Math.min(1, (P.x * B.x + P.y * B.y) / len2));
  return Math.hypot(P.x - t * B.x, P.y - t * B.y);
}

/**
 * @param toleranceM 이 거리(미터)보다 직선에서 덜 벗어난 점은 뺍니다
 */
export function simplifyPath<T extends Coordinate>(path: T[], toleranceM = 8): T[] {
  if (path.length < 3) return path.slice();
  const keep = new Array<boolean>(path.length).fill(false);
  keep[0] = true;
  keep[path.length - 1] = true;
  // 재귀 대신 스택: 경로가 수천 점이어도 호출 깊이 제한에 안 걸림
  const stack: [number, number][] = [[0, path.length - 1]];
  while (stack.length > 0) {
    const [first, last] = stack.pop()!;
    let maxDist = 0;
    let index = -1;
    for (let i = first + 1; i < last; i += 1) {
      const d = distanceToSegment(path[i], path[first], path[last]);
      if (d > maxDist) {
        maxDist = d;
        index = i;
      }
    }
    if (index !== -1 && maxDist > toleranceM) {
      keep[index] = true;
      stack.push([first, index], [index, last]);
    }
  }
  return path.filter((_, i) => keep[i]);
}
