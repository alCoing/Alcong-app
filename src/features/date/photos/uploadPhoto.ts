/**
 * 사진 파일을 서버에 올리고 등록에 쓸 주소를 돌려준다.
 *
 * 서버가 아직 없어서 목업 단계에서는 올리지 않고 기기 주소를 그대로 쓴다 (`repositories.date.addPhotos`가 그대로 받아 저장).
 * TODO: 서버 API가 나오면 `src/data/remote/upload.ts`의 presign 방식(`uploadImage(uri, 'PHOTO')`)으로 올리고
 * 돌려받은 key를 등록 요청에 넘긴다. 이때 iOS ph:// 주소는 업로드할 수 없으니 `PhotoDetail.localUri`를 써야 한다.
 */
export async function uploadPhotoFile(uri: string): Promise<string> {
  return uri;
}
