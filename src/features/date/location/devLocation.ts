import { backgroundSource } from './backgroundSource';
import { fakeRouteSource } from './fakeRouteSource';
import { foregroundSource } from './foregroundSource';
import { hasBackgroundPermission } from './permissions';
import type { LocationSource } from './types';

let useFakeRoute = false;

/** 개발자 패널: 에뮬레이터에서도 경로가 보이도록 가짜 이동 경로를 쓴다 (다음 데이트 시작부터 적용) */
export function setUseFakeRoute(value: boolean) {
  useFakeRoute = value;
}

export function isUsingFakeRoute() {
  return useFakeRoute;
}

/** 지금 쓸 위치 소스: 항상 허용이면 백그라운드 태스크, 아니면 앱을 켜 둔 동안만 */
export async function getLocationSource(): Promise<{
  source: LocationSource;
  background: boolean;
}> {
  if (__DEV__ && useFakeRoute)
    // 개발용 가짜 경로는 화면 끄기와 상관없으니 "앱을 켜 둔 동안만" 안내를 띄우지 않게 true로 둔다
    return { source: fakeRouteSource, background: true };
  if (await hasBackgroundPermission()) return { source: backgroundSource, background: true };
  return { source: foregroundSource, background: false };
}
