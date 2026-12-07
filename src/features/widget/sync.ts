import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { PetSpecies } from '@/types';

import { PET_IMAGES } from '../pet/display';
import { buildWidgetTimeline, EMPTY_WIDGET_PROPS, type WidgetSource } from './data';

/**
 * 위젯을 쓸 수 있는지. Expo Go에는 위젯 네이티브 모듈이 없고,
 * Android 위젯은 아직 만들지 않았습니다 (expo-widgets의 Android 지원은 enableAndroid로 따로 켬).
 */
export const widgetsSupported =
  Platform.OS === 'ios' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export type WidgetInput = Omit<WidgetSource, 'images'> & {
  species: PetSpecies | null;
  /** 상대 최신 그림 (data URI 또는 file://) */
  partnerDrawing: string | null;
  /** 오늘의 주제 위젯에 보일 그림 (공개되면 상대 그림, 아니면 내 그림) */
  topicDrawing: string | null;
};

/** 위젯 데이터 저장 + 갱신 요청. 지원하지 않는 환경이면 아무것도 안 함 */
export async function pushWidgets(input: WidgetInput, ts: number) {
  if (!widgetsSupported) return;
  // 네이티브 모듈을 Expo Go에서 불러오지 않도록 여기서만 불러옴
  const native = await import('./native');

  const [pet, drawing, topic] = await Promise.all([
    native.saveWidgetImage(
      // PET_IMAGES는 require()한 앱 그림 (번호)
      input.species ? (PET_IMAGES[input.species] as number) : null,
      'pet',
    ),
    native.saveWidgetImage(input.partnerDrawing, 'partner-drawing'),
    native.saveWidgetImage(input.topicDrawing, 'topic-drawing'),
  ]);
  native.updateWidgets(buildWidgetTimeline({ ...input, images: { pet, drawing, topic } }, ts));
}

/** 로그아웃·연결 해제 뒤 위젯을 처음 상태로 (지난 커플의 그림과 D+N이 남지 않게) */
export async function clearWidgets() {
  if (!widgetsSupported) return;
  const native = await import('./native');
  native.updateWidgets([{ date: new Date(), props: EMPTY_WIDGET_PROPS }]);
}
