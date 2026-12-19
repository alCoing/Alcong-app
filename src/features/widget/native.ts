/**
 * 위젯에 값 넘기기. 플랫폼별 구현은 `native.ios.ts`, `native.android.ts`에 있고,
 * 이 파일은 그 밖의 플랫폼(웹)과 타입 검사용입니다.
 */
import type { WidgetProps } from './data';

export type WidgetEntry = { date: Date; props: WidgetProps };

/** 타임라인 적용. 첫 항목이 지금 값 */
export function updateWidgets(_entries: WidgetEntry[]): void {}
