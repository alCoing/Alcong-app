import {
  FAIL_WAIT_MS,
  LOCK_GRACE_MS,
  MAX_FAILS,
  isValidPin,
  nextFailState,
  shouldLockOnReturn,
} from '../pin';

describe('앱 잠금 규칙', () => {
  it('숫자 4자리만 비밀번호로 받는다', () => {
    expect(isValidPin('0420')).toBe(true);
    expect(isValidPin('042')).toBe(false);
    expect(isValidPin('04a0')).toBe(false);
    expect(isValidPin('04200')).toBe(false);
  });

  it(`${MAX_FAILS}번 틀리면 잠시 기다리게 하고 횟수를 다시 센다`, () => {
    let state = { fails: 0, retryAt: null as number | null };
    for (let i = 1; i < MAX_FAILS; i++) {
      state = nextFailState(state, 1000);
      expect(state).toEqual({ fails: i, retryAt: null });
    }
    expect(nextFailState(state, 1000)).toEqual({ fails: 0, retryAt: 1000 + FAIL_WAIT_MS });
  });

  it('잠금이 켜져 있고 백그라운드에 충분히 있었을 때만 잠근다', () => {
    expect(shouldLockOnReturn(true, 0, LOCK_GRACE_MS)).toBe(true);
    expect(shouldLockOnReturn(true, 0, LOCK_GRACE_MS - 1)).toBe(false);
    expect(shouldLockOnReturn(false, 0, LOCK_GRACE_MS)).toBe(false);
    expect(shouldLockOnReturn(true, null, LOCK_GRACE_MS)).toBe(false);
  });
});
