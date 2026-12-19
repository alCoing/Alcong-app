import { Column, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps } from '@/features/widget/data';

/**
 * Android 홈 화면 위젯 (Jetpack Glance로 그려짐): "우리가 만난 지" + D+N. iOS 알콩 위젯과 같은 내용.
 * Android는 위젯 크기를 레이아웃에 넘겨주지 않아서 소형·중형을 따로 만듭니다.
 * 새 위젯은 이슈 #99에서 더합니다.
 * 'widget' 함수는 문자열로 바뀌어 따로 돌기 때문에 바깥 상수·함수를 쓸 수 없습니다 (색은 직접 적음).
 */
export const AndroidAlcongSmall = createWidget<WidgetProps>(
  'AndroidAlcongSmall',
  (props) => {
    'widget';
    return (
      <Column
        horizontalAlignment="center"
        verticalArrangement="center"
        modifiers={[fillMaxSize(), background('#FFE3EC'), cornerRadius(20), paddingAll(10)]}>
        <Text color="#565A63" style={{ fontSize: 12 }}>
          우리가 만난 지
        </Text>
        <Text color="#23252B" style={{ fontSize: 26, fontWeight: 'bold' }}>
          {props.daysText}
        </Text>
      </Column>
    );
  },
  EMPTY_WIDGET_PROPS,
);

export const AndroidAlcongMedium = createWidget<WidgetProps>(
  'AndroidAlcongMedium',
  (props) => {
    'widget';
    return (
      <Column
        horizontalAlignment="center"
        verticalArrangement="center"
        modifiers={[fillMaxSize(), background('#FFE3EC'), cornerRadius(20), paddingAll(14)]}>
        <Text color="#565A63" style={{ fontSize: 13 }}>
          우리가 만난 지
        </Text>
        <Text color="#23252B" style={{ fontSize: 34, fontWeight: 'bold' }}>
          {props.daysText}
        </Text>
      </Column>
    );
  },
  EMPTY_WIDGET_PROPS,
);
