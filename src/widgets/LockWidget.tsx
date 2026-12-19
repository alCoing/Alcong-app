import { AccessoryWidgetBackground, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { containerBackground, font, lineLimit, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps, withoutNulls } from '@/features/widget/data';

/**
 * 잠금화면 위젯 (iOS 16+, Figma 142:217 아래): 원형 D+N, 사각형 D+N 글(데이트 중이면 그 줄 추가), 한 줄. 글자는 D+N 그대로 유지.
 * 잠금화면에서는 시스템이 흑백으로 칠하므로 색을 정하지 않습니다.
 */
const LockWidget = createWidget<WidgetProps>(
  'LockWidget',
  (props, environment) => {
    'widget';
    const family = environment.widgetFamily;

    if (family === 'accessoryInline') {
      return (
        <Text modifiers={[containerBackground('clear', 'widget'), widgetURL('alcong:///')]}>
          {props.lockLine}
        </Text>
      );
    }

    if (family === 'accessoryRectangular') {
      return (
        <VStack
          alignment="leading"
          spacing={4}
          modifiers={[containerBackground('clear', 'widget'), widgetURL('alcong:///')]}>
          <Text modifiers={[font({ size: 13 }), lineLimit(1)]}>우리가 만난 지</Text>
          <Text modifiers={[font({ size: 22, weight: 'bold' }), lineLimit(1)]}>
            {props.daysText}
          </Text>
          <Text modifiers={[font({ size: 11 }), lineLimit(1)]}>{props.activeLine}</Text>
        </VStack>
      );
    }

    // 원형: 회색 원 바탕 위에 D+N (Figma 잠금화면 원형)
    return (
      <ZStack modifiers={[containerBackground('clear', 'widget'), widgetURL('alcong:///')]}>
        <AccessoryWidgetBackground />
        <VStack spacing={0}>
          <Text modifiers={[font({ size: 20, weight: 'bold' })]}>
            {props.days == null ? '♥' : String(props.days)}
          </Text>
          <Text modifiers={[font({ size: 10 })]}>
            {props.days == null ? '알콩' : `D+${props.days}`}
          </Text>
        </VStack>
      </ZStack>
    );
  },
  withoutNulls(EMPTY_WIDGET_PROPS),
);

export default LockWidget;
