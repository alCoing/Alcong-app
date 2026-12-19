/**
 * 받은 위치를 데이트 기록에 올린다. 지금은 몇 점씩 모아서 바로 보내고, 실패하면 다음에 다시 보낸다.
 * (오프라인 저장 큐와 재시도는 위치 포인트 큐 이슈에서 이 파일 안쪽을 바꾼다.)
 */
import { repositories } from '@/data';
import { uid } from '@/lib/id';
import type { TrackPoint } from '@/types';

import type { LocationFix } from './types';

const BATCH_SIZE = 5;

let buffer: { sessionId: string; point: Omit<TrackPoint, 'author'> }[] = [];
let flushing: Promise<void> = Promise.resolve();

/** 위치를 기록 대기열에 넣고 돌려준다 (화면에 바로 그리려고) */
export function recordFix(sessionId: string, fix: LocationFix): TrackPoint {
  const point = { clientPointId: uid(), ...fix };
  buffer.push({ sessionId, point });
  if (buffer.length >= BATCH_SIZE) void flushPoints();
  return { ...point, author: 'me' };
}

/** 모인 점을 보낸다. 실패하면 남겨 두고 다음 기회에 다시 보낸다 */
export function flushPoints(): Promise<void> {
  flushing = flushing.then(async () => {
    const batch = buffer;
    buffer = [];
    const bySession = new Map<string, typeof batch>();
    for (const item of batch)
      bySession.set(item.sessionId, [...(bySession.get(item.sessionId) ?? []), item]);
    for (const [sessionId, items] of bySession) {
      try {
        await repositories.date.uploadPoints(
          sessionId,
          items.map((i) => i.point),
        );
      } catch {
        // 못 보낸 건 다시 대기열 앞에 (끝난 데이트 등으로 영영 실패하면 아래에서 버린다)
        buffer = [...items, ...buffer];
      }
    }
  });
  return flushing;
}

/** 이 데이트의 대기 중인 점을 버린다 (끝났거나 지워졌을 때) */
export function dropPending(sessionId: string) {
  buffer = buffer.filter((i) => i.sessionId !== sessionId);
}
