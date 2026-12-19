import { detectStays } from '@/lib/stay';

const MIN = 60 * 1000;
const T0 = 1_700_000_000_000;

/** 같은 자리에서 일정 간격으로 찍은 점 */
function around(lat: number, lng: number, fromMin: number, toMin: number, step = 2) {
  const out = [];
  for (let m = fromMin; m <= toMin; m += step) {
    out.push({
      lat: lat + (m % 3) * 0.00002,
      lng: lng + (m % 2) * 0.00002,
      recordedAt: T0 + m * MIN,
    });
  }
  return out;
}

/** 걸어서 이동하는 점 (약 1.2km) */
function walk(fromMin: number, toMin: number) {
  const out = [];
  for (let m = fromMin; m <= toMin; m += 1) {
    const f = (m - fromMin) / (toMin - fromMin);
    out.push({ lat: 37.54 + f * 0.01, lng: 127.04 + f * 0.01, recordedAt: T0 + m * MIN });
  }
  return out;
}

describe('detectStays', () => {
  it('카페 1시간 → 이동 → 식당 1시간에서 두 곳을 찾는다', () => {
    const points = [
      ...around(37.54, 127.04, 0, 60),
      ...walk(61, 80),
      ...around(37.55, 127.05, 81, 141),
    ];
    const stays = detectStays(points);
    expect(stays).toHaveLength(2);
    expect(stays[0].endedAt - stays[0].startedAt).toBeGreaterThanOrEqual(55 * MIN);
    expect(stays[1].lat).toBeCloseTo(37.55, 3);
  });

  it('오래 머물지 않으면 머문 곳이 아니다', () => {
    expect(detectStays(around(37.54, 127.04, 0, 6))).toHaveLength(0);
  });

  it('계속 걷기만 하면 머문 곳이 없다', () => {
    expect(detectStays(walk(0, 90))).toHaveLength(0);
  });

  it('한 점만 멀리 튀어도 머문 곳이 끊기지 않는다', () => {
    const points = around(37.54, 127.04, 0, 40);
    points.splice(5, 0, { lat: 37.6, lng: 127.2, recordedAt: points[4].recordedAt + MIN });
    const stays = detectStays(points);
    expect(stays).toHaveLength(1);
    expect(stays[0].endedAt - stays[0].startedAt).toBeGreaterThanOrEqual(38 * MIN);
  });

  it('가만히 있을 땐 점이 거의 안 오고 떠날 때 한 점만 와도 머문 곳으로 본다', () => {
    // 위치 추적은 움직일 때만 점을 주므로 도착 점과 출발 직후 점 사이가 1시간이다
    const points = [
      { lat: 37.54, lng: 127.04, recordedAt: T0 },
      { lat: 37.54008, lng: 127.04, recordedAt: T0 + 60 * MIN },
    ];
    expect(detectStays(points)).toHaveLength(1);
  });

  it('빈 입력', () => {
    expect(detectStays([])).toEqual([]);
  });
});
