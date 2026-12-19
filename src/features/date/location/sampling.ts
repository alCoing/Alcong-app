/** 받은 위치를 기록할지 정하는 규칙 (순수 함수) */
import { distanceMeters } from '@/lib/geo';

import { MAX_ACCURACY_M, MAX_SPEED_MS, MIN_STEP_M, MIN_STEP_MS } from './constants';
import type { LocationFix } from './types';

const coord = (f: LocationFix) => ({ latitude: f.lat, longitude: f.lng });

export type RejectReason = 'accuracy' | 'old' | 'duplicate' | 'jump';

/** 기록하면 null, 버리면 이유. `last`는 직전에 기록한 점 */
export function rejectReason(fix: LocationFix, last: LocationFix | null): RejectReason | null {
  if (fix.accuracy !== null && fix.accuracy > MAX_ACCURACY_M) return 'accuracy';
  if (!last) return null;
  const dt = fix.recordedAt - last.recordedAt;
  if (dt <= 0) return 'old';
  const dist = distanceMeters(coord(last), coord(fix));
  if (dist < MIN_STEP_M && dt < MIN_STEP_MS) return 'duplicate';
  if (dist / (dt / 1000) > MAX_SPEED_MS) return 'jump';
  return null;
}

/** 순서대로 규칙을 적용해 기록할 점만 남긴다. `last`는 직전에 기록한 점 */
export function filterFixes(
  fixes: LocationFix[],
  last: LocationFix | null,
): { accepted: LocationFix[]; last: LocationFix | null } {
  const accepted: LocationFix[] = [];
  let prev = last;
  for (const fix of [...fixes].sort((a, b) => a.recordedAt - b.recordedAt)) {
    if (rejectReason(fix, prev) === null) {
      accepted.push(fix);
      prev = fix;
    }
  }
  return { accepted, last: prev };
}
