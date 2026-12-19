import { filterFixes, rejectReason } from '../sampling';
import type { LocationFix } from '../types';

const T0 = 1_700_000_000_000;
const fix = (over: Partial<LocationFix> = {}): LocationFix => ({
  lat: 37.5,
  lng: 127,
  accuracy: 10,
  speed: null,
  recordedAt: T0,
  ...over,
});
/** 북쪽으로 meters 만큼 (위도 1도 ≈ 111km) */
const north = (meters: number) => 37.5 + meters / 111_000;

describe('rejectReason', () => {
  it('첫 점은 정확도만 좋으면 기록', () => {
    expect(rejectReason(fix(), null)).toBeNull();
  });
  it('정확도가 50m보다 나쁘면 버린다 (null은 통과)', () => {
    expect(rejectReason(fix({ accuracy: 51 }), null)).toBe('accuracy');
    expect(rejectReason(fix({ accuracy: 50 }), null)).toBeNull();
    expect(rejectReason(fix({ accuracy: null }), null)).toBeNull();
  });
  it('시간이 거꾸로이거나 같으면 버린다', () => {
    expect(rejectReason(fix({ recordedAt: T0 }), fix())).toBe('old');
    expect(rejectReason(fix({ recordedAt: T0 - 1 }), fix())).toBe('old');
  });
  it('거의 안 움직였고 시간도 짧으면 같은 점', () => {
    expect(rejectReason(fix({ recordedAt: T0 + 1000 }), fix())).toBe('duplicate');
  });
  it('안 움직여도 시간이 충분히 지나면 기록 (머문 곳 감지에 필요)', () => {
    expect(rejectReason(fix({ recordedAt: T0 + 60_000 }), fix())).toBeNull();
  });
  it('걷는 속도로 움직이면 기록', () => {
    expect(rejectReason(fix({ lat: north(14), recordedAt: T0 + 10_000 }), fix())).toBeNull();
  });
  it('순간이동 수준이면 GPS 튐으로 버린다', () => {
    expect(rejectReason(fix({ lat: north(2000), recordedAt: T0 + 5000 }), fix())).toBe('jump');
  });
});

describe('filterFixes', () => {
  it('순서가 섞여 와도 시간순으로 정리하고 걸러진 점은 다음 기준이 되지 않는다', () => {
    const fixes = [
      fix({ lat: north(20), recordedAt: T0 + 10_000 }),
      fix({ lat: north(500), accuracy: 120, recordedAt: T0 + 6_000 }), // 정확도 나쁨
      fix({ lat: north(10), recordedAt: T0 + 5_000 }),
    ];
    const { accepted, last } = filterFixes(fixes, fix());
    expect(accepted.map((f) => f.recordedAt)).toEqual([T0 + 5_000, T0 + 10_000]);
    expect(last).toBe(accepted[1]);
  });
  it('받은 게 없으면 기준을 그대로 둔다', () => {
    const base = fix();
    expect(filterFixes([], base)).toEqual({ accepted: [], last: base });
  });
});
