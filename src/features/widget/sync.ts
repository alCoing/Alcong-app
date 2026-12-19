import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { buildWidgetTimeline, EMPTY_WIDGET_PROPS, type WidgetSource } from './data';

/** 위젯을 쓸 수 있는지. Expo Go에는 위젯 네이티브 모듈이 없어서 개발 빌드(iOS, Android)에서만 */
export const widgetsSupported =
  (Platform.OS === 'ios' || Platform.OS === 'android') &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export type WidgetInput = WidgetSource;

/** 위젯 데이터 저장 + 갱신 요청. 지원하지 않는 환경이면 아무것도 안 함 */
export async function pushWidgets(input: WidgetInput, ts: number) {
  if (!widgetsSupported) return;
  // 네이티브 모듈을 Expo Go에서 불러오지 않도록 여기서만 불러옴
  const native = await import('./native');
  native.updateWidgets(buildWidgetTimeline(input, ts));
}

/** 로그아웃·연결 해제 뒤 위젯을 처음 상태로 (지난 커플의 D+N이 남지 않게) */
export async function clearWidgets() {
  if (!widgetsSupported) return;
  const native = await import('./native');
  native.updateWidgets([{ date: new Date(), props: EMPTY_WIDGET_PROPS }]);
}
