import type { PhotoMeta } from './types';

/**
 * 중복 등록 방지 ID (서버의 clientAssetId). 사진 앱의 asset id에서 만들어서
 * 같은 사진을 두 번 올려도, 앱을 껐다 켜도 항상 같은 값이다. 서버는 같은 ID를 한 번만 저장한다.
 */
export function photoClientId(assetId: string): string {
  return `ml:${assetId}`;
}

/**
 * 선택기가 asset id를 주지 않은 사진용 대체 ID. 파일 이름·크기·촬영 시각이 같으면 같은 사진으로 본다.
 * (asset id가 있으면 항상 `photoClientId`를 쓴다)
 */
export function fallbackAssetId(parts: {
  fileName?: string | null;
  fileSize?: number | null;
  takenAt: number;
}): string {
  return `picked-${parts.fileName ?? 'unknown'}-${parts.fileSize ?? 0}-${parts.takenAt}`;
}

export const clientIdOf = (m: Pick<PhotoMeta, 'assetId'>) => photoClientId(m.assetId);
