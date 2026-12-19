/**
 * 받은 위치 → 걸러서 → 기기 저장소에 쌓기. 포그라운드와 백그라운드 태스크가 같이 쓴다.
 * 이 함수가 끝나면 점은 기기에 저장돼 있어서, 앱이 꺼져도 다음에 이어서 보낼 수 있다.
 */
import { uid } from '@/lib/id';

import { appendPoints } from './pointStore';
import { filterFixes } from './sampling';
import { readTrackingState, writeTrackingState } from './trackingState';
import type { LocationFix } from './types';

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
  return accepted;
}
