/**
 * 위젯에 값 넘기기. 플랫폼별 구현은 `native.ios.ts`, `native.android.ts`에 있고,
 * 이 파일은 그 밖의 플랫폼(웹)과 타입 검사용입니다.
 */
import type { WidgetProps } from './data';

export type WidgetEntry = { date: Date; props: WidgetProps };

/** 타임라인 적용. 첫 항목이 지금 값 */
export function updateWidgets(_entries: WidgetEntry[]): void {}

/** 그림을 위젯 공유 폴더에 저장. 이 플랫폼에는 위젯이 없으므로 저장하지 않음 */
export async function saveWidgetImage(
  _src: string | number | null,
  _name: string,
): Promise<string | null> {
  return null;
}
