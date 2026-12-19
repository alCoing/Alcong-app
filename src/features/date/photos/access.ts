/**
 * 사진 권한 상태 판정 (순수 함수). 시스템 API 호출은 `permissions.ts`.
 *
 * 플랫폼 차이
 * - iOS: 허용 / "선택한 사진만"(limited) / 거부. limited면 앱이 볼 수 있는 사진이 사용자가 고른 것뿐이라
 *   데이트 시간대 사진을 자동으로 찾을 수 없다. `presentPermissionsPickerAsync`로 더 고르게 하거나 직접 고르게 한다.
 * - Android 13+: READ_MEDIA_IMAGES 하나만 요청한다 (동영상·오디오는 필요 없다).
 *   Android 14+는 "선택한 사진만 허용"이 있고 expo-media-library가 이를 limited로 알려 준다.
 * - Android는 사진의 EXIF 위치를 읽으려면 ACCESS_MEDIA_LOCATION을 따로 허락받아야 한다. 없어도 사진 모으기는 되고 위치만 경로로 추정한다.
 */
export type PhotoAccess = 'full' | 'limited' | 'undetermined' | 'denied' | 'blocked';

export interface PermissionLike {
  status: string;
  granted: boolean;
  canAskAgain: boolean;
  accessPrivileges?: 'all' | 'limited' | 'none';
}

export function toPhotoAccess(p: PermissionLike): PhotoAccess {
  if (p.granted) return p.accessPrivileges === 'limited' ? 'limited' : 'full';
  if (p.status === 'undetermined') return 'undetermined';
  return p.canAskAgain ? 'denied' : 'blocked';
}

/** 사진 안내 화면의 모습 */
export type PhotoGuideView = 'intro' | 'limited' | 'denied' | 'blocked';

export type PhotoAfterRequest =
  { kind: 'done' } | { kind: 'show'; view: Exclude<PhotoGuideView, 'intro'> };

/** 시스템 요청 직후: 전체 허용이면 다음으로, 아니면 이유를 안내 */
export function decideAfterPhotoRequest(access: PhotoAccess): PhotoAfterRequest {
  switch (access) {
    case 'full':
      return { kind: 'done' };
    case 'limited':
      return { kind: 'show', view: 'limited' };
    case 'blocked':
      return { kind: 'show', view: 'blocked' };
    default:
      return { kind: 'show', view: 'denied' };
  }
}

/** 사진을 자동으로 찾을 수 있는지 (limited는 사용자가 고른 사진 안에서만 찾는다) */
export const canScanLibrary = (a: PhotoAccess) => a === 'full' || a === 'limited';
