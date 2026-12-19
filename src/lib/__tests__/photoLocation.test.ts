import { MINUTE } from '@/lib/clock';

import { estimatePhotoLocation } from '../photoLocation';

const T0 = 1_000_000_000_000;
const pt = (min: number, lat: number, lng: number) => ({ lat, lng, recordedAt: T0 + min * MINUTE });

describe('사진 위치 추정', () => {
  it('앞뒤 점 사이면 시간 비율로 보간한다', () => {
    const r = estimatePhotoLocation([pt(0, 37, 127), pt(10, 38, 128)], T0 + 5 * MINUTE);
    expect(r?.lat).toBeCloseTo(37.5);
    expect(r?.lng).toBeCloseTo(127.5);
    const q = estimatePhotoLocation([pt(0, 37, 127), pt(10, 38, 128)], T0 + 2.5 * MINUTE);
    expect(q?.lat).toBeCloseTo(37.25);
  });

  it('정렬되지 않은 점도 처리한다', () => {
    const r = estimatePhotoLocation([pt(10, 38, 128), pt(0, 37, 127)], T0 + 5 * MINUTE);
    expect(r?.lat).toBeCloseTo(37.5);
  });

  it('촬영 시각과 같은 점이 있으면 그 점', () => {
    expect(estimatePhotoLocation([pt(0, 37, 127), pt(5, 37.2, 127.2)], T0 + 5 * MINUTE)).toEqual({
      lat: 37.2,
      lng: 127.2,
    });
  });

  it('경로 앞뒤 바깥은 허용 오차 안이면 가까운 끝점, 넘으면 null', () => {
    const pts = [pt(0, 37, 127), pt(10, 38, 128)];
    expect(estimatePhotoLocation(pts, T0 - 9 * MINUTE)).toEqual({ lat: 37, lng: 127 });
    expect(estimatePhotoLocation(pts, T0 + 19 * MINUTE)).toEqual({ lat: 38, lng: 128 });
    expect(estimatePhotoLocation(pts, T0 - 11 * MINUTE)).toBeNull();
    expect(estimatePhotoLocation(pts, T0 + 21 * MINUTE)).toBeNull();
  });

  it('두 점이 너무 벌어져 있으면 잇지 않고 가까운 점만 쓴다', () => {
    const pts = [pt(0, 37, 127), pt(60, 38, 128)];
    // 가운데(30분)는 양쪽 다 허용 오차 밖
    expect(estimatePhotoLocation(pts, T0 + 30 * MINUTE)).toBeNull();
    // 한쪽에 가까우면 그 점
    expect(estimatePhotoLocation(pts, T0 + 5 * MINUTE)).toEqual({ lat: 37, lng: 127 });
    expect(estimatePhotoLocation(pts, T0 + 55 * MINUTE)).toEqual({ lat: 38, lng: 128 });
  });

  it('점이 없으면 null', () => {
    expect(estimatePhotoLocation([], T0)).toBeNull();
  });
});
