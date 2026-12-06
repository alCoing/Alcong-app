import { imageToPngBase64 } from '@/components/canvas/image';
import { savePngToGallery, type SaveResult } from '@/lib/gallery';

/** 그림 한 장을 사진 앱에 저장 */
export function saveDrawingToGallery(image: string, name: string): Promise<SaveResult> {
  return savePngToGallery(imageToPngBase64(image), name);
}
