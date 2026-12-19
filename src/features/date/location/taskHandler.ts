/** 백그라운드 위치 태스크가 받은 값을 처리하는 부분 (순수에 가깝게 분리해서 테스트한다) */
import { ingestFixes } from './ingest';
import { flushPoints } from './uploader';
import { readTrackingState } from './trackingState';
import type { LocationFix } from './types';

/** expo-location 태스크가 주는 위치 (필요한 값만) */
export interface TaskLocation {
  coords: { latitude: number; longitude: number; accuracy: number | null; speed: number | null };
  timestamp: number;
}

export function toFixes(locations: TaskLocation[]): LocationFix[] {
  return locations.map((l) => ({
    lat: l.coords.latitude,
    lng: l.coords.longitude,
    accuracy: l.coords.accuracy,
    // 음수는 "알 수 없음"
    speed: l.coords.speed != null && l.coords.speed >= 0 ? l.coords.speed : null,
    recordedAt: l.timestamp,
  }));
}

type Listener = (fixes: LocationFix[]) => void;
const listeners = new Set<Listener>();

/** 앱이 켜져 있을 때 화면이 새 점을 바로 받으려는 구독 (태스크는 같은 JS 환경에서 돈다) */
export function onTaskFixes(cb: Listener) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** 태스크 본체. 기록 중인 데이트가 없으면 아무것도 하지 않는다 */
export async function handleTaskLocations(locations: TaskLocation[]): Promise<void> {
  const state = await readTrackingState();
  if (!state) return;
  const accepted = await ingestFixes(state.sessionId, toFixes(locations));
  if (accepted.length === 0) return;
  listeners.forEach((cb) => cb(accepted));
  // 앱 프로세스가 살아 있는 동안은 백그라운드에서도 바로 올린다 (오프라인·백오프 중이면 건너뜀)
  void flushPoints();
}
