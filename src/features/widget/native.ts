/**
 * 위젯과 실제로 주고받는 부분 (개발 빌드 iOS 전용).
 * Expo Go에는 expo-widgets 네이티브 모듈이 없으므로 이 파일은 `sync.ts`가 필요할 때만 불러옵니다.
 */
import { ImageFormat, Skia } from '@shopify/react-native-skia';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { widgetsDirectory } from 'expo-widgets';

import AlcongWidget from '@/widgets/AlcongWidget';
import LockWidget from '@/widgets/LockWidget';
import TopicWidget from '@/widgets/TopicWidget';

import type { WidgetProps } from './data';

const WIDGETS = [AlcongWidget, TopicWidget, LockWidget];

/** 위젯 그림 크기 (px). 위젯이 커도 이 정도면 충분하고 파일이 작음 */
const SIZE = 360;

function svgToPngBase64(svg: string): string | null {
  const dom = Skia.SVG.MakeFromString(svg);
  const surface = Skia.Surface.MakeOffscreen(SIZE, SIZE);
  if (!dom || !surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#FFFFFF'));
  canvas.drawSvg(dom, SIZE, SIZE);
  surface.flush();
  return surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG);
}

/**
 * 그림을 위젯 공유 폴더에 PNG로 저장. 위젯(SwiftUI)은 data URI와 SVG를 못 읽어서 파일로 바꿔 둡니다.
 * @param src data URI(PNG·SVG), file:// 경로, 또는 `require()`한 앱 그림
 * @returns 공유 폴더의 file:// 경로. 바꿀 수 없으면 null
 */
export async function saveWidgetImage(src: string | number | null, name: string) {
  if (src === null || !widgetsDirectory) return null;
  const target = new File(widgetsDirectory, `${name}.png`);

  if (typeof src === 'number') {
    const [asset] = await Asset.loadAsync(src);
    if (!asset.localUri) return null;
    await new File(asset.localUri).copy(target, { overwrite: true });
    return target.uri;
  }
  if (src.startsWith('data:image/png;base64,')) {
    await target.write(src.slice('data:image/png;base64,'.length), { encoding: 'base64' });
    return target.uri;
  }
  if (src.startsWith('data:image/svg+xml')) {
    const body = src.slice(src.indexOf(',') + 1);
    const svg = src.includes(';base64,') ? atob(body) : decodeURIComponent(body);
    const png = svgToPngBase64(svg);
    if (!png) return null;
    await target.write(png, { encoding: 'base64' });
    return target.uri;
  }
  if (src.startsWith('file://')) {
    await new File(src).copy(target, { overwrite: true });
    return target.uri;
  }
  return null;
}

export function updateWidgets(entries: { date: Date; props: WidgetProps }[]) {
  for (const widget of WIDGETS) widget.updateTimeline(entries);
}
