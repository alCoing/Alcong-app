import type { Timestamp } from '@/types';

export const PIN_LENGTH = 4;
/** 연속으로 이만큼 틀리면 잠시 못 누름 */
export const MAX_FAILS = 5;
export const FAIL_WAIT_MS = 30 * 1000;
/**
 * 백그라운드에 이보다 오래 있다 돌아오면 잠금.
 * 사진 고르기처럼 앱이 잠깐 뒤로 가는 경우까지 잠그지 않으려고 여유를 둠
 */
export const LOCK_GRACE_MS = 30 * 1000;

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);
}

export interface FailState {
  fails: number;
  /** 이 시각까지 입력 막음 */
  retryAt: Timestamp | null;
}

/** 틀렸을 때 다음 상태. MAX_FAILS번 틀리면 기다리게 하고 횟수를 다시 셈 */
export function nextFailState(state: FailState, ts: Timestamp): FailState {
  const fails = state.fails + 1;
  if (fails >= MAX_FAILS) return { fails: 0, retryAt: ts + FAIL_WAIT_MS };
  return { fails, retryAt: null };
}

/** 백그라운드에서 돌아왔을 때 잠글지 */
export function shouldLockOnReturn(enabled: boolean, leftAt: Timestamp | null, ts: Timestamp) {
  return enabled && leftAt !== null && ts - leftAt >= LOCK_GRACE_MS;
}
