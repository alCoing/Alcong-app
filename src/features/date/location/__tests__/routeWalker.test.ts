import { distanceMeters } from '@/lib/geo';

import { createRouteWalker } from '../routeWalker';

const A = { lat: 37.5, lng: 127.0 };
const B = { lat: 37.5, lng: 127.01 }; // 약 880m
const C = { lat: 37.51, lng: 127.01 }; // 약 1.1km

const d = (p: { lat: number; lng: number }, q: { lat: number; lng: number }) =>
  distanceMeters({ latitude: p.lat, longitude: p.lng }, { latitude: q.lat, longitude: q.lng });

describe('createRouteWalker', () => {
  it('호출마다 정해진 거리만큼 간다', () => {
    const next = createRouteWalker([A, B, C], 100);
    const p1 = next();
    const p2 = next();
    expect(d(A, p1)).toBeCloseTo(100, -1);
    expect(d(p1, p2)).toBeCloseTo(100, -1);
  });

  it('경유지를 지나 다음 구간으로 이어진다', () => {
    const next = createRouteWalker([A, B, C], 500);
    next();
    const p2 = next(); // 1000m: B(880m)를 지나 C 쪽으로
    expect(p2.lng).toBeCloseTo(B.lng, 4);
    expect(p2.lat).toBeGreaterThan(B.lat);
  });

  it('끝에 닿으면 마지막 자리에 머문다', () => {
    const next = createRouteWalker([A, B], 1000);
    expect(next()).toEqual(B);
    expect(next()).toEqual(B);
  });
});
