import type { Coordinate } from '@/lib/geo';

/**
 * 격자 클러스터링 (순수 함수).
 * 지도 SDK에 클러스터링이 없어서, 보이는 영역 높이(latitudeDelta)를 격자로 나눠 같은 칸의 점을 하나로 묶는다.
 * 확대할수록 칸이 작아져 자연스럽게 풀린다. 점이 많지 않은 데이트 기록(수십~수백 개)에는 이 정도로 충분하다.
 */

export type ClusterInput = Coordinate & { id: string };

export type Cluster<T extends ClusterInput> = Coordinate & {
  /** 점 하나면 그 점의 id, 묶음이면 `cluster:<칸 좌표>` */
  id: string;
  count: number;
  items: T[];
};

type Options = {
  /** 한 칸의 세로 크기를 보이는 영역 높이의 몇 배로 할지. 작을수록 잘게 묶인다. 기본 0.12 */
  cellRatio?: number;
};

export function clusterPoints<T extends ClusterInput>(
  points: T[],
  latitudeDelta: number,
  { cellRatio = 0.12 }: Options = {},
): Cluster<T>[] {
  const cell = Math.max(latitudeDelta * cellRatio, 1e-6);
  const buckets = new Map<string, T[]>();
  for (const p of points) {
    const key = `${Math.floor(p.latitude / cell)}:${Math.floor(p.longitude / cell)}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(p);
    else buckets.set(key, [p]);
  }
  const clusters: Cluster<T>[] = [];
  for (const [key, items] of buckets) {
    if (items.length === 1) {
      const [only] = items;
      clusters.push({
        id: only.id,
        latitude: only.latitude,
        longitude: only.longitude,
        count: 1,
        items,
      });
      continue;
    }
    const latitude = items.reduce((sum, p) => sum + p.latitude, 0) / items.length;
    const longitude = items.reduce((sum, p) => sum + p.longitude, 0) / items.length;
    clusters.push({ id: `cluster:${key}`, latitude, longitude, count: items.length, items });
  }
  return clusters;
}
