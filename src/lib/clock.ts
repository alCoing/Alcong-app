/**
 * 앱의 현재 시각. `Date.now()` 대신 이 함수를 씁니다.
 * 목업 단계에서 개발자 패널이 시간을 앞으로 돌릴 수 있게 오프셋을 둡니다. 서버 연동 뒤에는 오프셋이 항상 0입니다.
 */
export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

let offsetMs = 0;

export function now(): number {
  return Date.now() + offsetMs;
}

export function setClockOffset(ms: number) {
  offsetMs = ms;
}

export function getClockOffset(): number {
  return offsetMs;
}
