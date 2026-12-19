import * as MediaLibrary from 'expo-media-library/legacy';
import { PermissionsAndroid, Platform } from 'react-native';

import { toPhotoAccess, type PhotoAccess } from './access';

export type { PhotoAccess } from './access';

/**
 * Android 13+는 이미지 권한만 요청한다. app.json의 `granularPermissions: ['photo']`와 같아야 한다.
 * (SDK 58 문서: 지정하지 않으면 동영상·오디오까지 요청해서 Android 13+에서 거절될 수 있다)
 */
const GRANULAR = ['photo'] as const;

/** 지금 사진 권한 (요청하지 않고 확인만) */
export async function getPhotoAccess(): Promise<PhotoAccess> {
  try {
    return toPhotoAccess(await MediaLibrary.getPermissionsAsync(false, [...GRANULAR]));
  } catch {
    return 'denied';
  }
}

/**
 * 사진 권한 요청. 허용되면 Android는 사진의 위치(ACCESS_MEDIA_LOCATION)도 이어서 요청한다.
 * 위치 권한을 거절해도 사진 접근 결과에는 영향이 없다.
 */
export async function requestPhotoAccess(): Promise<PhotoAccess> {
  let access: PhotoAccess;
  try {
    access = toPhotoAccess(await MediaLibrary.requestPermissionsAsync(false, [...GRANULAR]));
  } catch {
    return 'denied';
  }
  if (access === 'full' || access === 'limited') await requestMediaLocation();
  return access;
}

/** Android 10+에서 사진 EXIF의 위치를 읽을 수 있는지. iOS는 사진 권한만 있으면 읽혀서 항상 true */
export async function hasMediaLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version < 29) return true;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_MEDIA_LOCATION);
  } catch {
    return false;
  }
}

async function requestMediaLocation() {
  if (Platform.OS !== 'android' || Platform.Version < 29) return;
  try {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_MEDIA_LOCATION);
  } catch {
    // 위치를 못 읽어도 사진은 모을 수 있다 (경로로 추정)
  }
}

/** "선택한 사진만" 상태에서 사용자가 사진을 더 고르게 하는 시스템 화면 (iOS, Android 14+) */
export async function presentMorePhotos(): Promise<void> {
  try {
    await MediaLibrary.presentPermissionsPickerAsync(['photo']);
  } catch {
    // 지원하지 않는 OS 버전이면 조용히 넘어가고 직접 고르기를 안내한다
  }
}
