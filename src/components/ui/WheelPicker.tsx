import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, radius } from '@/theme';

/** 줄 간격 (Figma 143:367~370: 줄 중심 사이 약 64) */
export const WHEEL_ITEM_HEIGHT = 64;
/** 위아래로 한 줄씩 보임 */
export const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * 3;

type ColumnProps = {
  items: readonly string[];
  index: number;
  onChange: (index: number) => void;
  width: number;
  accessibilityLabel?: string;
};

/**
 * 휠 한 열. 선택된 줄은 28 ink, 나머지는 20 pickerFaded.
 * 선택 배경(핑크 띠)은 WheelHighlight로 여러 열 뒤에 한 번만 깝니다.
 */
export function WheelColumn({ items, index, onChange, width, accessibilityLabel }: ColumnProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const [centered, setCentered] = useState(index);
  // 바깥에서 index가 바뀌면 가운데 줄 표시도 맞춤 (렌더 중 상태 맞추기 패턴)
  const [prevIndex, setPrevIndex] = useState(index);
  if (prevIndex !== index) {
    setPrevIndex(index);
    setCentered(index);
  }

  useEffect(() => {
    ref.current?.scrollTo({ y: index * WHEEL_ITEM_HEIGHT, animated: false });
  }, [index, items.length]);

  const indexFrom = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    Math.max(
      0,
      Math.min(items.length - 1, Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT)),
    );

  return (
    <ScrollView
      ref={ref}
      style={{ width, height: WHEEL_HEIGHT }}
      contentContainerStyle={{ paddingVertical: WHEEL_ITEM_HEIGHT }}
      showsVerticalScrollIndicator={false}
      snapToInterval={WHEEL_ITEM_HEIGHT}
      decelerationRate="fast"
      scrollEventThrottle={16}
      nestedScrollEnabled
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const next = e.nativeEvent.actionName === 'increment' ? index + 1 : index - 1;
        if (next >= 0 && next < items.length) onChange(next);
      }}
      onScroll={(e) => {
        const i = indexFrom(e);
        if (i !== centered) {
          setCentered(i);
          Haptics.selectionAsync();
        }
      }}
      onMomentumScrollEnd={(e) => {
        const i = indexFrom(e);
        if (i !== index) onChange(i);
      }}>
      {items.map((label, i) => (
        <View key={label} style={styles.item}>
          <AppText
            variant={i === centered ? 'sheetTitle' : 'button'}
            color={i === centered ? 'ink' : 'pickerFaded'}>
            {label}
          </AppText>
        </View>
      ))}
    </ScrollView>
  );
}

/** 가운데 선택 줄 배경 (Figma: 높이 52, r12, 연한 핑크 + 텍스처) */
export function WheelHighlight() {
  return (
    <View style={styles.highlight}>
      <PencilTexture />
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (WHEEL_HEIGHT - 52) / 2,
    height: 52,
    overflow: 'hidden',
    backgroundColor: colors.primarySoft,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.input,
  },
});
