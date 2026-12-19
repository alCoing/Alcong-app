import type { DatePhotoInput, TrackPoint } from '@/types';
import { estimatePhotoLocation } from '@/lib/photoLocation';

import { photoClientId } from './clientId';
import type { PhotoMeta, PhotoSource } from './types';
import { uploadPhotoFile } from './uploadPhoto';

/**
 * 사진 한 장을 서버에 등록할 입력으로 만든다.
 * 위치 우선순위: 사진 자체의 위치(EXIF) → 내 경로로 추정(`locationEstimated`) → 없음.
 */
export async function prepareDatePhoto(
  meta: PhotoMeta,
  deps: {
    source: PhotoSource;
    /** 추정에 쓸 내 이동 경로 */
    track: readonly Pick<TrackPoint, 'lat' | 'lng' | 'recordedAt'>[];
    upload?: (uri: string) => Promise<string>;
  },
): Promise<DatePhotoInput> {
  let location = meta.location ?? null;
  let fileUri = meta.uri;
  if (!location) {
    const detail = await deps.source.readDetail(meta.assetId);
    location = detail.location;
    fileUri = detail.localUri ?? meta.uri;
  }

  let estimated = false;
  if (!location) {
    location = estimatePhotoLocation(deps.track, meta.takenAt);
    estimated = location !== null;
  }

  return {
    uri: await (deps.upload ?? uploadPhotoFile)(fileUri),
    takenAt: meta.takenAt,
    lat: location?.lat ?? null,
    lng: location?.lng ?? null,
    locationEstimated: estimated,
    clientId: photoClientId(meta.assetId),
  };
}
