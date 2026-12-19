import { fakeRouteSource } from './fakeRouteSource';
import { foregroundSource } from './foregroundSource';
import type { LocationSource } from './types';

let useFakeRoute = false;

/** 개발자 패널: 에뮬레이터에서도 경로가 보이도록 가짜 이동 경로를 쓴다 (다음 데이트 시작부터 적용) */
export function setUseFakeRoute(value: boolean) {
  useFakeRoute = value;
}

export function isUsingFakeRoute() {
  return useFakeRoute;
}

/** 지금 쓸 위치 소스 */
export function getLocationSource(): LocationSource {
  return __DEV__ && useFakeRoute ? fakeRouteSource : foregroundSource;
}
