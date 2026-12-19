import { clusterPoints } from '@/lib/cluster';
import { distanceMeters, pathLengthMeters, regionForCoordinates } from '@/lib/geo';

const p = (id: string, latitude: number, longitude: number) => ({ id, latitude, longitude });

describe('clusterPoints — 격자 클러스터링', () => {
  it('점이 없으면 빈 배열', () => {
    expect(clusterPoints([], 0.1)).toEqual([]);
  });

  it('멀리 떨어진 점은 각각 그대로 둔다', () => {
    const result = clusterPoints([p('a', 37.5, 127.0), p('b', 37.6, 127.1)], 0.05);
    expect(result.map((c) => c.id).sort()).toEqual(['a', 'b']);
    expect(result.every((c) => c.count === 1)).toBe(true);
  });

  it('가까운 점은 하나로 묶고 중심은 평균이다', () => {
    const result = clusterPoints([p('a', 37.5, 127.0), p('b', 37.5001, 127.0001)], 0.1);
    expect(result).toHaveLength(1);
    expect(result[0].count).toBe(2);
    expect(result[0].id.startsWith('cluster:')).toBe(true);
    expect(result[0].latitude).toBeCloseTo(37.50005, 5);
  });

  it('확대하면(영역이 작아지면) 풀린다', () => {
    const pts = [p('a', 37.5, 127.0), p('b', 37.5003, 127.0003)];
    expect(clusterPoints(pts, 0.1)).toHaveLength(1);
    expect(clusterPoints(pts, 0.0005)).toHaveLength(2);
  });

  it('묶인 점의 개수 합은 입력 개수와 같다', () => {
    const pts = Array.from({ length: 50 }, (_, i) =>
      p(`p${i}`, 37.5 + (i % 7) * 0.01, 127 + (i % 5) * 0.01),
    );
    const total = clusterPoints(pts, 0.1).reduce((s, c) => s + c.count, 0);
    expect(total).toBe(50);
  });
});

describe('geo', () => {
  it('좌표가 없으면 영역도 없다', () => {
    expect(regionForCoordinates([])).toBeNull();
  });

  it('점 하나는 최소 확대 폭을 갖는다', () => {
    const r = regionForCoordinates([{ latitude: 37.5, longitude: 127 }]);
    expect(r?.latitudeDelta).toBeGreaterThan(0);
    expect(r?.latitude).toBe(37.5);
  });

  it('여러 점을 여백과 함께 감싼다', () => {
    const r = regionForCoordinates(
      [
        { latitude: 37.5, longitude: 127.0 },
        { latitude: 37.6, longitude: 127.2 },
      ],
      0,
    );
    expect(r?.latitude).toBeCloseTo(37.55);
    expect(r?.longitudeDelta).toBeCloseTo(0.2);
  });

  it('위도 0.01도는 약 1.1km', () => {
    const d = distanceMeters(
      { latitude: 37.5, longitude: 127 },
      { latitude: 37.51, longitude: 127 },
    );
    expect(d).toBeGreaterThan(1100);
    expect(d).toBeLessThan(1120);
  });

  it('경로 길이는 구간 거리의 합', () => {
    const a = { latitude: 37.5, longitude: 127 };
    const b = { latitude: 37.51, longitude: 127 };
    const c = { latitude: 37.52, longitude: 127 };
    expect(pathLengthMeters([a, b, c])).toBeCloseTo(distanceMeters(a, c), 0);
    expect(pathLengthMeters([a])).toBe(0);
  });
});
