import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps, withoutNulls } from '@/features/widget/data';

/**
 * 홈 화면 위젯: "우리가 만난 지" + D+N. 소형·중형 모두 같은 모양입니다.
 * 새 위젯은 이슈 #99에서 더합니다.
 * 'widget' 함수는 문자열로 바뀌어 위젯 런타임에서 돌기 때문에 바깥 상수·함수를 쓸 수 없습니다 (색은 직접 적음).
 */
const AlcongWidget = createWidget<WidgetProps>(
  'AlcongWidget',
  (props) => {
    'widget';
    return (
      <VStack
        spacing={4}
        modifiers={[containerBackground('#FFE3EC', 'widget'), widgetURL('alcong:///')]}>
        <Text modifiers={[font({ size: 13 }), foregroundStyle('#565A63')]}>우리가 만난 지</Text>
        <Text modifiers={[font({ size: 34, weight: 'bold' }), foregroundStyle('#23252B')]}>
          {props.daysText}
        </Text>
      </VStack>
    );
  },
  withoutNulls(EMPTY_WIDGET_PROPS),
);

export default AlcongWidget;
