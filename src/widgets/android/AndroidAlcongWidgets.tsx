import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps } from '@/features/widget/data';

/**
 * Android 홈 화면 위젯 (Jetpack Glance로 그려짐): 소형은 "우리가 만난 지" + D+N(데이트 중이면 한 줄 추가), 중형은 D+N + 최근 데이트. iOS 알콩 위젯과 같은 내용.
 * Android는 위젯 크기를 레이아웃에 넘겨주지 않아서 소형·중형을 따로 만듭니다.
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
        <Text color="#FF6F96" style={{ fontSize: 10 }} maxLines={1}>
          {props.activeLine}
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
      <Row
        horizontalArrangement="spaceEvenly"
        verticalAlignment="center"
        modifiers={[fillMaxSize(), background('#FFE3EC'), cornerRadius(20), paddingAll(14)]}>
        <Column horizontalAlignment="center" verticalArrangement="center">
          <Text color="#565A63" style={{ fontSize: 13 }}>
            우리가 만난 지
          </Text>
          <Text color="#23252B" style={{ fontSize: 34, fontWeight: 'bold' }}>
            {props.daysText}
          </Text>
        </Column>
        <Column horizontalAlignment="start" verticalArrangement="center">
          <Text color="#FF6F96" style={{ fontSize: 12, fontWeight: 'bold' }} maxLines={1}>
            {props.activeLine || '최근 데이트'}
          </Text>
          <Text color="#23252B" style={{ fontSize: 15, fontWeight: 'bold' }} maxLines={1}>
            {props.recentDay || '아직 기록이 없어요'}
          </Text>
          <Text color="#23252B" style={{ fontSize: 13 }} maxLines={1}>
            {props.recentMeta}
          </Text>
          <Text color="#565A63" style={{ fontSize: 12 }} maxLines={2}>
            {props.recentPlaces}
          </Text>
        </Column>
      </Row>
    );
  },
  EMPTY_WIDGET_PROPS,
);
