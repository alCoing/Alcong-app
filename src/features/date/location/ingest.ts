/**
 * 받은 위치 → 걸러서 → 기기 저장소에 쌓기. 포그라운드와 백그라운드 태스크가 같이 쓴다.
 * 이 함수가 끝나면 점은 기기에 저장돼 있어서, 앱이 꺼져도 다음에 이어서 보낼 수 있다.
 */
import { uid } from '@/lib/id';

import { enforceQueueCap } from './uploader';
import { appendPoints } from './pointStore';
import { filterFixes } from './sampling';
import { readTrackingState, writeTrackingState } from './trackingState';
import type { LocationFix } from './types';

/** 점을 기록할 때 큐 상한을 확인할 확률 (평균 20번에 한 번) */
const CAP_CHECK_RATE = 0.05;

/** @returns 기록한(걸러지고 남은) 점. 기록 중인 데이트가 다르면 빈 배열 */
export async function ingestFixes(sessionId: string, fixes: LocationFix[]): Promise<LocationFix[]> {
  const state = await readTrackingState();
  const last = state?.sessionId === sessionId ? state.last : null;
  const { accepted, last: nextLast } = filterFixes(fixes, last);
  if (accepted.length === 0) return [];
  await appendPoints(
    sessionId,
    accepted.map((fix) => ({ clientPointId: uid(), ...fix })),
  );
  await writeTrackingState({ sessionId, last: nextLast });
  // 오프라인이 길어져도 큐가 한없이 커지지 않게 가끔 상한을 확인한다 (태스크가 새로 깨어나도 상태가 필요 없게 확률로)
  if (Math.random() < CAP_CHECK_RATE) await enforceQueueCap();
  return accepted;
}
