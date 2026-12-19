import { dragPosition, pageAngle, pageShade, snapTarget } from '../flip';

describe('dragPosition', () => {
  it('왼쪽으로 끌면 앞으로 (쪽 번호가 늘어남)', () => {
    expect(dragPosition(2, -180, 360, 2, 5)).toBeCloseTo(2.5);
  });

  it('현재 쪽에서 앞뒤 한 쪽을 넘지 않는다', () => {
    expect(dragPosition(2, -1000, 360, 2, 5)).toBe(3);
    expect(dragPosition(2, 1000, 360, 2, 5)).toBe(1);
  });

  it('첫 쪽 앞, 마지막 쪽 뒤로는 못 간다', () => {
    expect(dragPosition(0, 300, 360, 0, 4)).toBe(0);
    expect(dragPosition(3, -300, 360, 3, 4)).toBe(3);
  });
});

describe('snapTarget', () => {
  it('조금만 끌고 느리게 뗐으면 제자리', () => {
    expect(snapTarget(2.1, 0, 2, 5)).toBe(2);
    expect(snapTarget(1.9, 0, 2, 5)).toBe(2);
  });

  it('충분히 끌었으면 넘어간다', () => {
    expect(snapTarget(2.4, 0, 2, 5)).toBe(3);
    expect(snapTarget(1.6, 0, 2, 5)).toBe(1);
  });

  it('빠르게 쓸면 조금만 끌어도 넘어간다', () => {
    expect(snapTarget(2.1, -900, 2, 5)).toBe(3);
    expect(snapTarget(1.9, 900, 2, 5)).toBe(1);
  });

  it('끌던 반대 방향으로 속도가 나면 제자리로 돌아간다', () => {
    expect(snapTarget(2.1, 900, 2, 5)).toBe(2);
    expect(snapTarget(1.9, -900, 2, 5)).toBe(2);
  });

  it('범위 밖으로는 안 간다', () => {
    expect(snapTarget(0, 900, 0, 3)).toBe(0);
    expect(snapTarget(2, -900, 2, 3)).toBe(2);
  });
});

describe('pageAngle / pageShade', () => {
  it('아직 안 넘어간 쪽은 0도, 다 넘어간 쪽은 90도', () => {
    expect(pageAngle(1, 2)).toBe(0);
    expect(pageAngle(2, 2)).toBe(0);
    expect(pageAngle(2.5, 2)).toBe(45);
    expect(pageAngle(3, 2)).toBe(90);
    expect(pageAngle(5, 2)).toBe(90);
  });

  it('그림자는 위 쪽이 걷힐수록 옅어진다', () => {
    expect(pageShade(1, 2)).toBe(1);
    expect(pageShade(1.5, 2)).toBe(0.5);
    expect(pageShade(2, 2)).toBe(0);
    expect(pageShade(3, 2)).toBe(0);
  });
});
