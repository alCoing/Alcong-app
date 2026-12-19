/**
 * 기기에 쌓인 점을 데이트 기록에 올린다. 보낸 조각만 지우고 실패하면 남겨서 다음에 다시 보낸다.
 * (배치 크기·재시도 간격·저장 상한은 위치 포인트 큐 이슈에서 이 파일 안쪽을 바꾼다.)
 */
import { repositories } from '@/data';

import { clearSession, listChunks, removeChunks } from './pointStore';

let flushing: Promise<void> = Promise.resolve();

/** 쌓인 점을 모두 보낸다. 한 조각이 실패하면 그 데이트는 거기서 멈춘다 */
export function flushPoints(): Promise<void> {
  flushing = flushing.then(async () => {
    const failed = new Set<string>();
    for (const chunk of await listChunks()) {
      if (failed.has(chunk.sessionId)) continue;
      try {
        await repositories.date.uploadPoints(chunk.sessionId, chunk.points);
        await removeChunks([chunk.key]);
      } catch {
        failed.add(chunk.sessionId);
      }
    }
  });
  return flushing;
}

/** 이 데이트에 쌓인 점을 버린다 (끝났거나 지워졌을 때) */
export function dropPending(sessionId: string) {
  return clearSession(sessionId);
}
