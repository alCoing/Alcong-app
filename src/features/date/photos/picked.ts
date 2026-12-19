import { parseExifDate, parseExifLocation } from './exif';
import { fallbackAssetId } from './clientId';
import type { PhotoMeta } from './types';

/** 선택기가 돌려주는 사진 중 우리가 쓰는 부분 */
export interface PickedAsset {
  uri: string;
  assetId?: string | null;
  fileName?: string | null;
  fileSize?: number;
  exif?: Record<string, unknown> | null;
}

/**
 * 직접 고른 사진 → 목록 항목. 촬영 시각은 EXIF에서만 믿고 읽는다(선택기는 파일 시각을 주지 않는다).
 * 시각을 못 읽은 사진은 데이트 시간대 안인지 알 수 없어서 null (호출한 쪽이 "제외" 안내를 한다).
 */
export function toPickedMeta(asset: PickedAsset): PhotoMeta | null {
  const takenAt = parseExifDate(asset.exif);
  if (takenAt === null) return null;
  return {
    assetId:
      asset.assetId ??
      fallbackAssetId({ fileName: asset.fileName, fileSize: asset.fileSize, takenAt }),
    uri: asset.uri,
    takenAt,
    location: parseExifLocation(asset.exif),
  };
}
