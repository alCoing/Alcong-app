/**
 * 위치 포인트 큐 규칙. 저장은 `pointStore.ts`(조각 단위 append-only)가 하고,
 * 여기서는 "몇 개씩 꺼낼지, 넘치면 무엇을 버릴지, 실패하면 얼마 뒤에 다시 할지"를 정한다 (순수 함수).
 */
import type { Chunk } from './pointStore';

/** 한 번에 보내는 점 수. 걷는 속도로 약 1시간 치 (서버의 한 번 최대 개수 설정값 확정 전의 앱 쪽 기준) */
export const UPLOAD_BATCH_SIZE = 500;
/** 기기에 쌓아 둘 수 있는 점 수. 점 하나가 JSON 약 150바이트라 20,000개는 3MB 안팎 */
export const QUEUE_MAX_POINTS = 20_000;
/** 재시도 간격: 5초에서 시작해 두 배씩, 최대 5분 */
export const BACKOFF_BASE_MS = 5000;
export const BACKOFF_MAX_MS = 5 * 60 * 1000;

export const countPoints = (chunks: Chunk[]) => chunks.reduce((n, c) => n + c.points.length, 0);

/**
 * 한 데이트의 맨 앞 조각부터 `max`개 안쪽으로 묶는다. 조각은 쪼개지 않아서 (보낸 조각만 지우면 되도록)
 * 첫 조각이 `max`보다 커도 하나는 꼭 담는다.
 */
export function takeBatch(chunks: Chunk[], max = UPLOAD_BATCH_SIZE): Chunk[] {
  if (chunks.length === 0) return [];
  const sessionId = chunks[0].sessionId;
  const batch: Chunk[] = [];
  let n = 0;
  for (const c of chunks) {
    if (c.sessionId !== sessionId) continue;
    if (batch.length > 0 && n + c.points.length > max) break;
    batch.push(c);
    n += c.points.length;
  }
  return batch;
}

/** 상한을 넘으면 오래된 조각부터 버릴 키를 고른다 (경로 앞부분이 빠지는 쪽이 최근 위치를 잃는 것보다 낫다) */
export function chunksToDrop(chunks: Chunk[], limit = QUEUE_MAX_POINTS): string[] {
  let total = countPoints(chunks);
  const drop: string[] = [];
  for (const c of chunks) {
    if (total <= limit) break;
    drop.push(c.key);
    total -= c.points.length;
  }
  return drop;
}

/** 연속 실패 `failures`번째의 대기 시간 (밀리초). 1번째 5초, 2번째 10초, ... 최대 5분 */
export function backoffDelay(failures: number): number {
  if (failures <= 0) return 0;
  return Math.min(BACKOFF_BASE_MS * 2 ** (failures - 1), BACKOFF_MAX_MS);
}

/**
 * 다시 보내도 소용없는 오류인가 (끝났거나 지워진 데이트, 권한 없음). 이런 점은 버린다.
 * 네트워크 오류·서버 오류·요청 제한(429)·시간 초과(408)는 다시 시도한다.
 */
export function isPermanentUploadError(e: unknown): boolean {
  const err = e as { code?: unknown; status?: unknown } | null;
  // 목업 서버 오류 코드
  if (err?.code === 'conflict' || err?.code === 'notFound' || err?.code === 'unauthorized') {
    return true;
  }
  // 서버 응답 (ApiError)
  const status = typeof err?.status === 'number' ? err.status : 0;
  return status >= 400 && status < 500 && status !== 408 && status !== 429 && status !== 401;
}
