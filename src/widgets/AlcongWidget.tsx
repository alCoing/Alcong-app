import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  lineLimit,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps, withoutNulls } from '@/features/widget/data';

/**
 * 홈 화면 위젯.
 * 소형: 하트 + "우리가 만난 지" + D+N (데이트 중이면 아래에 한 줄)
 * 중형: 왼쪽 D+N, 오른쪽 최근 데이트(날짜·거리·시간·머문 곳). 데이트 중이면 그 줄을 맨 위에 보여 줌.
 * 사진·마스코트 그림은 위젯 확장에서 앱 파일을 읽는 설정이 필요해서 아직 넣지 않았습니다 (이슈 #99 보고 참고).
 * 'widget' 함수는 문자열로 바뀌어 위젯 런타임에서 돌기 때문에 바깥 상수·함수를 쓸 수 없습니다 (색은 직접 적음).
 */
const AlcongWidget = createWidget<WidgetProps>(
  'AlcongWidget',
  (props, environment) => {
    'widget';
    const background = [containerBackground('#FFE3EC', 'widget'), widgetURL('alcong:///')];

    if (environment.widgetFamily === 'systemMedium') {
      return (
        <HStack spacing={16} modifiers={background}>
          <VStack spacing={4}>
            <Image systemName="heart.fill" size={16} color="#FF6F96" />
            <Text modifiers={[font({ size: 13 }), foregroundStyle('#565A63')]}>우리가 만난 지</Text>
            <Text modifiers={[font({ size: 34, weight: 'bold' }), foregroundStyle('#23252B')]}>
              {props.daysText}
            </Text>
          </VStack>
          <VStack alignment="leading" spacing={3}>
            {props.activeLine ? (
              <Text
                modifiers={[
                  font({ size: 13, weight: 'bold' }),
                  foregroundStyle('#FF6F96'),
                  lineLimit(1),
                ]}>
                {props.activeLine}
              </Text>
            ) : (
              <Text modifiers={[font({ size: 12 }), foregroundStyle('#565A63')]}>최근 데이트</Text>
            )}
            <Text
              modifiers={[
                font({ size: 15, weight: 'bold' }),
                foregroundStyle('#23252B'),
                lineLimit(1),
              ]}>
              {props.recentDay || '아직 기록이 없어요'}
            </Text>
            <Text modifiers={[font({ size: 13 }), foregroundStyle('#23252B'), lineLimit(1)]}>
              {props.recentMeta}
            </Text>
            <Text modifiers={[font({ size: 12 }), foregroundStyle('#565A63'), lineLimit(2)]}>
              {props.recentPlaces}
            </Text>
          </VStack>
          <Spacer />
        </HStack>
      );
    }

    return (
      <VStack spacing={4} modifiers={background}>
        <Image systemName="heart.fill" size={16} color="#FF6F96" />
        <Text modifiers={[font({ size: 13 }), foregroundStyle('#565A63')]}>우리가 만난 지</Text>
        <Text modifiers={[font({ size: 34, weight: 'bold' }), foregroundStyle('#23252B')]}>
          {props.daysText}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle('#FF6F96'), lineLimit(1)]}>
          {props.activeLine}
        </Text>
      </VStack>
    );
  },
  withoutNulls(EMPTY_WIDGET_PROPS),
);

export default AlcongWidget;
