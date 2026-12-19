import * as Location from 'expo-location';

/**
 * - granted: 쓸 수 있음
 * - denied: 거절했지만 다시 물어볼 수 있음
 * - blocked: 다시 물어볼 수 없음 (설정에서 바꿔야 함)
 */
export type LocationPermission = 'granted' | 'denied' | 'blocked';

export interface LocationAccess {
  /** 앱 사용 중 위치 */
  status: LocationPermission;
  /** 항상 허용 (화면을 꺼도 기록). status가 granted일 때만 true일 수 있다 */
  background: boolean;
}

/**
 * 위치 권한을 순서대로 확인하고 없으면 요청한다: 앱 사용 중 → 항상 허용.
 * 항상 허용을 못 받아도 앱 사용 중만 있으면 시작할 수 있다 (앱을 켜 둔 동안만 기록).
 * 시스템 팝업 전에 용도를 설명하는 안내 화면(`/permissions/location`)이 이 함수를 부른다.
 */
export async function ensureLocationPermission(): Promise<LocationAccess> {
  let fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted && fg.canAskAgain) fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) return { status: fg.canAskAgain ? 'denied' : 'blocked', background: false };

  let bg = await Location.getBackgroundPermissionsAsync();
  if (!bg.granted && bg.canAskAgain) {
    try {
      bg = await Location.requestBackgroundPermissionsAsync();
    } catch {
      // 일부 기기·OS에서는 요청 자체가 실패한다. 앱 사용 중 기록으로 이어간다
    }
  }
  return { status: 'granted', background: bg.granted };
}

/** 지금 항상 허용 권한이 있는지 (요청하지 않고 확인만) */
export async function hasBackgroundPermission(): Promise<boolean> {
  try {
    return (await Location.getBackgroundPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * 지금 위치 권한 상태 (요청하지 않고 확인만). 데이트 시작 전에 안내 화면을 건너뛸지 정할 때 쓴다.
 * `status`는 앱 사용 중 권한, `background`는 항상 허용이다.
 */
export async function getLocationAccess(): Promise<LocationAccess> {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return { status: fg.canAskAgain ? 'denied' : 'blocked', background: false };
  return { status: 'granted', background: await hasBackgroundPermission() };
}
