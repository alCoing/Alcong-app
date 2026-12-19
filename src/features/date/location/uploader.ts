/**
 * 큐에 쌓인 위치를 서버로 보낸다 (at-least-once).
 * - 보낸 조각은 서버가 받았다고 답한 뒤에만 지운다. 응답을 못 받으면 남겨서 다시 보내고,
 *   서버가 clientPointId로 중복을 거른다.
 * - 오프라인이면 보내지 않고, 실패하면 지수 백오프로 기다린다.
 * - 앱이 다시 켜져도 남은 큐를 이어서 보낸다 (`useDateUploads`).
 */
import { repositories } from '@/data';
import { now } from '@/lib/clock';
import { useNetworkStore } from '@/lib/network';

import { chunksToDrop, backoffDelay, isPermanentUploadError, takeBatch } from './queue';
import { clearSession, listChunks, removeChunks, type Chunk } from './pointStore';

/** 보내기를 연달아 시도하지 않는 최소 간격 (강제가 아닐 때) */
const MIN_GAP_MS = 10_000;

let failures = 0;
let nextAttemptAt = 0;
let lastAttemptAt = 0;
let flushing: Promise<void> = Promise.resolve();

const isOnline = () => {
  const s = useNetworkStore.getState();
  return s.connected && !s.simulatedOffline;
};

/** 넘친 점 솎아 내기. 가장 오래된 조각부터 버린다 */
export async function enforceQueueCap(chunks?: Chunk[]) {
  const all = chunks ?? (await listChunks());
  const drop = chunksToDrop(all);
  if (drop.length > 0) {
    console.warn(`[date] 위치 큐가 가득 차서 오래된 조각 ${drop.length}개를 버려요`);
    await removeChunks(drop);
  }
}

/** 한 번 보내 보기. 끝까지 비웠으면 true */
async function drain(): Promise<boolean> {
  for (;;) {
    const chunks = await listChunks();
    if (chunks.length === 0) return true;
    await enforceQueueCap(chunks);
    const batch = takeBatch(chunks);
    const points = batch.flatMap((c) => c.points);
    try {
      await repositories.date.uploadPoints(batch[0].sessionId, points);
      await removeChunks(batch.map((c) => c.key));
      failures = 0;
    } catch (e) {
      if (isPermanentUploadError(e)) {
        // 끝났거나 없는 데이트라 다시 보내도 소용없음
        await removeChunks(batch.map((c) => c.key));
        continue;
      }
      failures += 1;
      nextAttemptAt = now() + backoffDelay(failures);
      return false;
    }
  }
}

/**
 * 큐를 비우려고 시도한다. 오프라인이거나 백오프 중이면 `force`가 아닌 이상 건너뛴다.
 * @returns 큐가 비었으면 true
 */
export function flushPoints(options: { force?: boolean } = {}): Promise<boolean> {
  const run = flushing.then(async () => {
    if (!options.force) {
      if (!isOnline()) return false;
      if (now() < nextAttemptAt || now() - lastAttemptAt < MIN_GAP_MS) return false;
    } else if (!isOnline()) {
      return false;
    }
    lastAttemptAt = now();
    return drain();
  });
  flushing = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** 이 데이트에 아직 못 보낸 점이 있는가 */
export async function hasPending(sessionId: string): Promise<boolean> {
  return (await listChunks(sessionId)).length > 0;
}

/** 이 데이트에 쌓인 점을 버린다 (끝났거나 지워졌을 때) */
export function dropPending(sessionId: string) {
  return clearSession(sessionId);
}

/** 테스트용: 백오프 상태 되돌리기 */
export function resetUploaderForTest() {
  failures = 0;
  nextAttemptAt = 0;
  lastAttemptAt = 0;
}
