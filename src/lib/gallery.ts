import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';

export type SaveResult = 'saved' | 'denied';

/**
 * PNG(base64)를 사진 앱에 저장. 쓰기 권한만 요청합니다.
 * 캐시 폴더에 파일로 쓴 뒤 사진 앱에 넣고, 캐시 파일은 지웁니다.
 */
export async function savePngToGallery(base64: string, name: string): Promise<SaveResult> {
  // app.json에서 Android 권한을 이미지로만 선언했으므로(granularPermissions) 요청도 이미지만.
  // 지정하지 않으면 동영상·오디오까지 요청해서 Android 13+에서 거절될 수 있음
  const permission = await requestPermissionsAsync(true, ['photo']);
  if (!permission.granted) return 'denied';

  const file = new File(Paths.cache, `alcong-${name}.png`);
  try {
    if (file.exists) file.delete();
    file.create();
    file.write(base64, { encoding: 'base64' });
    await Asset.create(file.uri);
    return 'saved';
  } finally {
    if (file.exists) file.delete();
  }
}
