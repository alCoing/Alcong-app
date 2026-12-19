import type { LatLng } from '@/types';

/** 사진 한 장의 가벼운 정보. 목록·썸네일에 쓰고, 위치는 올릴 때 읽는다 */
export interface PhotoMeta {
  /** MediaLibrary asset id (직접 고른 사진이면 선택기가 준 id나 파일 정보로 만든 값) */
  assetId: string;
  /** 보여 줄 주소 */
  uri: string;
  /** 촬영 시각 (ms) */
  takenAt: number;
  /** 이미 알고 있는 위치 (직접 고른 사진의 EXIF). 없으면 올릴 때 읽거나 경로로 추정 */
  location?: LatLng | null;
}

export interface TimeRange {
  /** ms, 이 시각 이후 */
  from: number;
  /** ms, 이 시각 이전 */
  to: number;
}

export interface PhotoPage {
  items: PhotoMeta[];
  /** 다음 쪽을 부를 때 `after`로 넘기는 값 */
  endCursor: string | null;
  hasNextPage: boolean;
}

/** 올릴 때 한 장에서 더 읽는 정보 */
export interface PhotoDetail {
  location: LatLng | null;
  /** 파일로 읽을 수 있는 주소 (iOS의 ph:// 주소는 업로드에 못 쓴다). 모르면 null */
  localUri: string | null;
}

/**
 * 사진을 읽어 오는 곳. 실제는 `expo-media-library`, 개발용은 가짜 소스를 끼운다 (`devSource.ts`).
 * 화면과 훅은 이 인터페이스만 안다.
 */
export interface PhotoSource {
  /** 시간대 안의 사진 개수 (가볍게) */
  count(range: TimeRange): Promise<number>;
  /** 시간대 안의 사진을 찍은 순서로 쪽 단위로 */
  list(range: TimeRange, opts: { first: number; after?: string | null }): Promise<PhotoPage>;
  /** 한 장의 위치·파일 주소 (EXIF를 읽어서 느리니 올릴 때만) */
  readDetail(assetId: string): Promise<PhotoDetail>;
}
