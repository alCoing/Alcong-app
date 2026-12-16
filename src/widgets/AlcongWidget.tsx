import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  resizable,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps, withoutNulls } from '@/features/widget/data';

/**
 * 홈 화면 위젯 (Figma 142:131): 상대 최신 그림 + ♥ D+N.
 * 그림이 없으면 연한 핑크 바탕에 펫 + D+N.
 * 'widget' 함수는 문자열로 바뀌어 위젯 런타임에서 돌기 때문에 바깥 상수·함수를 쓸 수 없습니다 (색은 직접 적음).
 */
const AlcongWidget = createWidget<WidgetProps>(
  'AlcongWidget',
  (props, environment) => {
    'widget';
    const medium = environment.widgetFamily === 'systemMedium';

    if (!props.drawingImage) {
      return (
        <VStack
          spacing={4}
          modifiers={[containerBackground('#FFE3EC', 'widget'), widgetURL('alcong:///')]}>
          {props.petImage ? (
            <Image
              uiImage={props.petImage}
              modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ height: 72 })]}
            />
          ) : null}
          <Text modifiers={[font({ size: 26, weight: 'bold' }), foregroundStyle('#23252B')]}>
            {props.daysText}
          </Text>
        </VStack>
      );
    }

    if (!medium) {
      return (
        <VStack
          alignment="leading"
          spacing={6}
          modifiers={[
            containerBackground('#FFFFFF', 'widget'),
            widgetURL('alcong:///drawing/history'),
          ]}>
          <Image
            uiImage={props.drawingImage}
            modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ maxWidth: 200 })]}
          />
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle('#23252B')]}>
            {props.days == null ? '♥' : `♥ ${props.daysText}`}
          </Text>
        </VStack>
      );
    }

    return (
      <HStack
        spacing={14}
        modifiers={[
          containerBackground('#FFFFFF', 'widget'),
          widgetURL('alcong:///drawing/history'),
        ]}>
        <Image
          uiImage={props.drawingImage}
          modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ maxWidth: 140 })]}
        />
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 13 }), foregroundStyle('#565A63')]}>
            {props.drawingCaption}
          </Text>
          <Text modifiers={[font({ size: 34, weight: 'bold' }), foregroundStyle('#23252B')]}>
            {props.daysText}
          </Text>
          <Spacer />
          <HStack>
            <Text modifiers={[font({ size: 14 }), foregroundStyle('#6B6F7A')]}>
              {props.petName}
            </Text>
            <Spacer />
            {props.petImage ? (
              <Image
                uiImage={props.petImage}
                modifiers={[
                  resizable(),
                  aspectRatio({ contentMode: 'fit' }),
                  frame({ height: 54 }),
                ]}
              />
            ) : null}
          </HStack>
        </VStack>
      </HStack>
    );
  },
  withoutNulls(EMPTY_WIDGET_PROPS),
);

export default AlcongWidget;
