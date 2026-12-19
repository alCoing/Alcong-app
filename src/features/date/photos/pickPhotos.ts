import * as ImagePicker from 'expo-image-picker';

import { toPickedMeta } from './picked';
import type { PhotoMeta } from './types';

/**
 * 시스템 사진 선택기로 직접 고르기. 사진 접근 권한 없이도 동작해서
 * (iOS "선택한 사진만", Play 정책상 전체 읽기 권한이 거절됐을 때) 자동 찾기의 대체 경로가 된다.
 */
export async function pickPhotosByHand(): Promise<{ picked: PhotoMeta[]; noTime: number }> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    // 촬영 시각·위치를 읽으려고 EXIF를 받는다. 압축하면 EXIF가 빠질 수 있어서 원본 품질
    exif: true,
    quality: 1,
  });
  if (result.canceled) return { picked: [], noTime: 0 };
  const picked: PhotoMeta[] = [];
  let noTime = 0;
  for (const asset of result.assets) {
    const meta = toPickedMeta(asset);
    if (meta) picked.push(meta);
    else noTime++;
  }
  return { picked, noTime };
}
