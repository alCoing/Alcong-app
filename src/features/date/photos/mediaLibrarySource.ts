import * as MediaLibrary from 'expo-media-library/legacy';

import type { PhotoSource } from './types';

/**
 * 사진 앱에서 읽는 실제 소스.
 *
 * SDK 58의 `expo-media-library`는 새 객체형 API(`Query`)가 기본이지만, 날짜 필터의 단위가
 * 플랫폼마다 문서와 구현이 달라서(문서는 초, iOS 구현은 밀리초 등) `legacy` API를 쓴다.
 * legacy는 `createdAfter/createdBefore`가 밀리초이고 `totalCount`로 개수를 바로 준다.
 */
export const mediaLibrarySource: PhotoSource = {
  async count(range) {
    const page = await MediaLibrary.getAssetsAsync({
      first: 1,
      mediaType: 'photo',
      createdAfter: range.from,
      createdBefore: range.to,
    });
    return page.totalCount;
  },

  async list(range, { first, after }) {
    const page = await MediaLibrary.getAssetsAsync({
      first,
      after: after ?? undefined,
      mediaType: 'photo',
      // 찍은 순서대로
      sortBy: [[MediaLibrary.SortBy.creationTime, true]],
      createdAfter: range.from,
      createdBefore: range.to,
    });
    return {
      items: page.assets.map((a) => ({ assetId: a.id, uri: a.uri, takenAt: a.creationTime })),
      endCursor: page.hasNextPage ? page.endCursor : null,
      hasNextPage: page.hasNextPage,
    };
  },

  async readDetail(assetId) {
    try {
      const info = await MediaLibrary.getAssetInfoAsync(assetId);
      return {
        // Android는 ACCESS_MEDIA_LOCATION이 없으면 위치가 비어 온다
        location: info.location
          ? { lat: info.location.latitude, lng: info.location.longitude }
          : null,
        localUri: info.localUri ?? null,
      };
    } catch {
      return { location: null, localUri: null };
    }
  },
};
