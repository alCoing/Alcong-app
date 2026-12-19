import { Image } from 'react-native';

import { MINUTE, now } from '@/lib/clock';

import type { PhotoAccess } from './access';
import { mediaLibrarySource } from './mediaLibrarySource';
import { getPhotoAccess } from './permissions';
import type { PhotoMeta, PhotoSource } from './types';

let useFake = false;

/** 개발자 패널: 사진 권한 없이도 화면을 확인하도록 가짜 사진 소스를 쓴다 */
export function setUseFakePhotos(value: boolean) {
  useFake = value;
}

export function isUsingFakePhotos() {
  return __DEV__ && useFake;
}

const FAKE_COUNT = 3;

// 캐릭터 그림을 가짜 사진으로 쓴다
const fakeUri = () =>
  Image.resolveAssetSource(require('@/assets/images/characters/alkong.png'))?.uri ?? '';

/**
 * 시간대를 4등분한 지점에 사진 3장을 만든다. 첫 장과 둘째 장은 위치가 없어서 경로로 추정되는 흐름을,
 * 셋째 장은 위치가 있는 흐름을 확인할 수 있다.
 */
export const fakePhotoSource: PhotoSource = {
  async count(range) {
    return fakeAll(range).length;
  },
  async list(range, { first, after }) {
    const all = fakeAll(range);
    const start = after ? Number(after) : 0;
    const items = all.slice(start, start + first);
    const end = start + items.length;
    return {
      items,
      endCursor: end < all.length ? String(end) : null,
      hasNextPage: end < all.length,
    };
  },
  async readDetail(assetId) {
    const withLocation = assetId.endsWith('-3');
    return {
      location: withLocation ? { lat: 37.5446, lng: 127.0559 } : null,
      localUri: null,
    };
  },
};

function fakeAll(range: { from: number; to: number }): PhotoMeta[] {
  const to = Math.min(range.to, now());
  const span = Math.max(to - range.from, MINUTE);
  return Array.from({ length: FAKE_COUNT }, (_, i) => ({
    assetId: `fake-${i + 1}`,
    uri: fakeUri(),
    takenAt: Math.round(range.from + (span * (i + 1)) / (FAKE_COUNT + 1)),
  }));
}

/** 지금 쓸 사진 소스 */
export function getPhotoSource(): PhotoSource {
  return isUsingFakePhotos() ? fakePhotoSource : mediaLibrarySource;
}

/** 개발용 가짜 소스를 켰으면 권한이 있는 것으로 본다 */
export async function getEffectivePhotoAccess(): Promise<PhotoAccess> {
  return isUsingFakePhotos() ? 'full' : getPhotoAccess();
}
