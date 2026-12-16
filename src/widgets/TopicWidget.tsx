import { Image, Text, VStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  resizable,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps, withoutNulls } from '@/features/widget/data';

/**
 * 오늘의 주제 위젯 (Figma 142:217): 아침엔 주제, 한 명이 그리면 진행 상태,
 * 둘 다 그리면 상대 그림. 누르면 오늘의 주제 화면.
 */
const TopicWidget = createWidget<WidgetProps>(
  'TopicWidget',
  (props) => {
    'widget';
    if (props.topicState === 'morning') {
      return (
        <VStack
          alignment="leading"
          spacing={6}
          modifiers={[containerBackground('#FFE3EC', 'widget'), widgetURL('alcong:///topic')]}>
          <Text modifiers={[font({ size: 12 }), foregroundStyle('#565A63')]}>
            {props.topicCaption}
          </Text>
          <Text
            modifiers={[
              font({ size: 20, weight: 'bold' }),
              foregroundStyle('#23252B'),
              lineLimit(3),
            ]}>
            {props.topicTitle}
          </Text>
        </VStack>
      );
    }

    const image = props.topicImage ?? props.petImage;
    return (
      <VStack
        spacing={6}
        modifiers={[containerBackground('#FFFFFF', 'widget'), widgetURL('alcong:///topic')]}>
        {image ? (
          <Image
            uiImage={image}
            modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ maxHeight: 96 })]}
          />
        ) : null}
        {props.topicState === 'both' ? null : (
          <Text modifiers={[font({ size: 12 }), foregroundStyle('#23252B'), lineLimit(2)]}>
            {props.topicCaption}
          </Text>
        )}
      </VStack>
    );
  },
  withoutNulls(EMPTY_WIDGET_PROPS),
);

export default TopicWidget;
