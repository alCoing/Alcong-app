import { Box, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  paddingAll,
  size,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_PROPS, type WidgetProps } from '@/features/widget/data';

/**
 * Android 홈 화면 위젯 (Jetpack Glance로 그려짐). iOS 알콩 위젯과 같은 내용.
 * Android는 위젯 크기를 레이아웃에 넘겨주지 않아서 소형·중형을 따로 만듭니다.
 * 'widget' 함수는 문자열로 바뀌어 따로 돌기 때문에 바깥 상수·함수를 쓸 수 없습니다 (색은 직접 적음).
 */
export const AndroidAlcongSmall = createWidget<WidgetProps>(
  'AndroidAlcongSmall',
  (props) => {
    'widget';
    if (!props.drawingImage) {
      return (
        <Column
          horizontalAlignment="center"
          verticalArrangement="center"
          modifiers={[fillMaxSize(), background('#FFE3EC'), cornerRadius(20), paddingAll(10)]}>
          {props.petImage ? (
            <Image source={{ uri: props.petImage }} contentScale="fit" modifiers={[size(72, 72)]} />
          ) : null}
          <Text color="#23252B" style={{ fontSize: 24, fontWeight: 'bold' }}>
            {props.daysText}
          </Text>
        </Column>
      );
    }
    return (
      <Column modifiers={[fillMaxSize(), background('#FFFFFF'), cornerRadius(20), paddingAll(12)]}>
        <Image
          source={{ uri: props.drawingImage }}
          contentScale="fit"
          modifiers={[fillMaxWidth(), height(100)]}
        />
        <Text color="#23252B" style={{ fontSize: 15, fontWeight: 'bold' }}>
          {props.days === null ? '♥' : `♥ ${props.daysText}`}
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
        verticalAlignment="center"
        modifiers={[fillMaxSize(), background('#FFFFFF'), cornerRadius(20), paddingAll(14)]}>
        {props.drawingImage ? (
          <Image
            source={{ uri: props.drawingImage }}
            contentScale="fit"
            modifiers={[size(130, 120)]}
          />
        ) : props.petImage ? (
          <Image source={{ uri: props.petImage }} contentScale="fit" modifiers={[size(110, 110)]} />
        ) : null}
        <Spacer modifiers={[width(14)]} />
        <Column>
          <Text color="#565A63" style={{ fontSize: 13 }}>
            {props.drawingImage ? props.drawingCaption : '우리가 만난 지'}
          </Text>
          <Text color="#23252B" style={{ fontSize: 32, fontWeight: 'bold' }}>
            {props.daysText}
          </Text>
          <Row verticalAlignment="center">
            <Text color="#6B6F7A" style={{ fontSize: 14 }}>
              {props.petName}
            </Text>
            {props.drawingImage && props.petImage ? (
              <Box modifiers={[paddingAll(4)]}>
                <Image
                  source={{ uri: props.petImage }}
                  contentScale="fit"
                  modifiers={[size(44, 50)]}
                />
              </Box>
            ) : null}
          </Row>
        </Column>
      </Row>
    );
  },
  EMPTY_WIDGET_PROPS,
);

/** 오늘의 주제 (아침 / 한 명만 그림 / 둘 다 완료) */
export const AndroidTopic = createWidget<WidgetProps>(
  'AndroidTopic',
  (props) => {
    'widget';
    if (props.topicState === 'morning' || props.topicState === 'none') {
      return (
        <Column
          verticalArrangement="center"
          modifiers={[fillMaxSize(), background('#FFE3EC'), cornerRadius(20), paddingAll(14)]}>
          <Text color="#565A63" style={{ fontSize: 12 }}>
            {props.topicState === 'morning' ? props.topicCaption : '오늘의 주제'}
          </Text>
          <Text color="#23252B" style={{ fontSize: 20, fontWeight: 'bold' }} maxLines={3}>
            {props.topicState === 'morning' ? props.topicTitle : props.topicCaption}
          </Text>
        </Column>
      );
    }
    const image = props.topicImage ?? props.petImage;
    return (
      <Column
        horizontalAlignment="center"
        verticalArrangement="center"
        modifiers={[fillMaxSize(), background('#FFFFFF'), cornerRadius(20), paddingAll(12)]}>
        {image ? (
          <Image
            source={{ uri: image }}
            contentScale="fit"
            modifiers={[fillMaxWidth(), height(90)]}
          />
        ) : null}
        {props.topicState === 'both' ? null : (
          <Text color="#23252B" style={{ fontSize: 12 }} maxLines={2}>
            {props.topicCaption}
          </Text>
        )}
      </Column>
    );
  },
  EMPTY_WIDGET_PROPS,
);
