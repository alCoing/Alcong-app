import * as Location from 'expo-location';

/**
 * - granted: 쓸 수 있음
 * - denied: 거절했지만 다시 물어볼 수 있음
 * - blocked: 다시 물어볼 수 없음 (설정에서 바꿔야 함)
 */
export type LocationPermission = 'granted' | 'denied' | 'blocked';

/** 앱 사용 중 위치 권한을 확인하고 없으면 요청한다 */
export async function ensureLocationPermission(): Promise<LocationPermission> {
  let res = await Location.getForegroundPermissionsAsync();
  if (!res.granted && res.canAskAgain) res = await Location.requestForegroundPermissionsAsync();
  if (res.granted) return 'granted';
  return res.canAskAgain ? 'denied' : 'blocked';
}
