import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';

import { imageToPngBase64 } from '@/components/canvas/image';

export type SaveResult = 'saved' | 'denied';

/**
 * 그림을 사진 앱에 저장. 쓰기 권한만 요청합니다.
 * 캐시 폴더에 PNG로 쓴 뒤 사진 앱에 넣고, 캐시 파일은 지웁니다.
 */
export async function saveDrawingToGallery(image: string, name: string): Promise<SaveResult> {
  const permission = await requestPermissionsAsync(true);
  if (!permission.granted) return 'denied';

  const file = new File(Paths.cache, `alcong-${name}.png`);
  try {
    if (file.exists) file.delete();
    file.create();
    file.write(imageToPngBase64(image), { encoding: 'base64' });
    await Asset.create(file.uri);
    return 'saved';
  } finally {
    if (file.exists) file.delete();
  }
}
