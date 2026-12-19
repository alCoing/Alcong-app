/**
 * 페이지 넘김 계산 (순수 함수). `PageFlipper`가 UI 스레드(worklet)에서 부른다.
 * 위치(`pos`)는 소수 쪽 번호: 3.4는 3쪽이 40% 넘어간 상태.
 */

/** 손을 뗐을 때 이만큼(쪽 단위) 넘어갔으면 다음 쪽으로 */
export const FLIP_DISTANCE = 0.3;
/** 이 속도(px/초)보다 빠르게 쓸면 거리와 상관없이 넘김 */
export const FLIP_VELOCITY = 600;
/** 완전히 넘어갔을 때 회전각 (도) */
export const FLIP_MAX_DEG = 90;

export function clamp(v: number, lo: number, hi: number): number {
  'worklet';
  return Math.min(Math.max(v, lo), hi);
}

/**
 * 드래그 중 위치. 시작 위치에서 손가락이 움직인 만큼(왼쪽으로 끌면 앞으로) 바뀌고,
 * 현재 쪽의 앞뒤 한 쪽 안에서, 0~마지막 쪽 사이로 제한한다.
 */
export function dragPosition(
  start: number,
  translationX: number,
  width: number,
  settled: number,
  count: number,
): number {
  'worklet';
  const raw = start - translationX / Math.max(width, 1);
  return clamp(raw, Math.max(0, settled - 1), Math.min(count - 1, settled + 1));
}

/** 손을 뗀 위치와 속도로 도착할 쪽을 정한다 */
export function snapTarget(pos: number, velocityX: number, settled: number, count: number): number {
  'worklet';
  const delta = pos - settled;
  let target = settled;
  if (delta > FLIP_DISTANCE || velocityX < -FLIP_VELOCITY) target = settled + 1;
  else if (delta < -FLIP_DISTANCE || velocityX > FLIP_VELOCITY) target = settled - 1;
  // 반대 방향으로 조금 끌었는데 속도만 반대면 넘기지 않는다
  if (delta > 0 && velocityX > FLIP_VELOCITY && delta < FLIP_DISTANCE) target = settled;
  if (delta < 0 && velocityX < -FLIP_VELOCITY && delta > -FLIP_DISTANCE) target = settled;
  return clamp(target, 0, count - 1);
}

/** `index`쪽의 회전각(도): 앞 쪽이 넘어간 만큼 접힌다. 아직 안 넘어갔으면 0, 다 넘어갔으면 90 */
export function pageAngle(pos: number, index: number): number {
  'worklet';
  return clamp(pos - index, 0, 1) * FLIP_MAX_DEG;
}

/** 아래 쪽에 드리우는 그림자 세기 (0~1): 위 쪽이 걷히면서 옅어진다 */
export function pageShade(pos: number, index: number): number {
  'worklet';
  return clamp(index - pos, 0, 1);
}
