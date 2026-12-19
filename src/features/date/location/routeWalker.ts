/** 정해진 경유지를 따라 일정 거리씩 걷는 가짜 이동 (개발자 패널 "가짜 이동 경로 재생"용, 순수 함수) */
import { distanceMeters } from '@/lib/geo';

export interface Waypoint {
  lat: number;
  lng: number;
}

/** 서울 성수동 → 서울숲 → 왕십리 (약 4km) */
export const DEMO_ROUTE: Waypoint[] = [
  { lat: 37.5446, lng: 127.0557 },
  { lat: 37.5444, lng: 127.0374 },
  { lat: 37.5612, lng: 127.0371 },
];

/**
 * 호출할 때마다 `stepM`미터씩 앞으로 간 위치를 돌려주는 함수를 만듭니다. 끝에 닿으면 그 자리에 머뭅니다.
 */
export function createRouteWalker(route: Waypoint[], stepM: number): () => Waypoint {
  let leg = 0;
  let along = 0;
  const legLength = (i: number) =>
    distanceMeters(
      { latitude: route[i].lat, longitude: route[i].lng },
      { latitude: route[i + 1].lat, longitude: route[i + 1].lng },
    );

  return () => {
    if (route.length < 2) return route[0];
    along += stepM;
    while (leg < route.length - 1 && along >= legLength(leg)) {
      along -= legLength(leg);
      leg += 1;
    }
    if (leg >= route.length - 1) return route[route.length - 1];
    const f = along / legLength(leg);
    const a = route[leg];
    const b = route[leg + 1];
    return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
  };
}
