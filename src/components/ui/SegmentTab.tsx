import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors } from '@/theme';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * 알약 모양 탭 전환 (Figma Segment 136:11: 362×46, 선택 알약 #FFC2D6 + 텍스처).
 * 예: 내 코드 만들기 / 코드 입력하기, 자기가 보낸 / 내가 보낸
 */
export function SegmentTab<T extends string>({ options, value, onChange, style }: Props<T>) {
  return (
    <View style={[styles.container, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync();
              onChange(option.value);
            }}
            style={[styles.item, selected && styles.itemSelected]}>
            {selected ? <PencilTexture /> : null}
            <AppText color={selected ? 'ink' : 'inkFaint'} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 46,
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 23,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: borderWidth.hairline,
    borderColor: 'transparent',
  },
  itemSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.line,
  },
});
