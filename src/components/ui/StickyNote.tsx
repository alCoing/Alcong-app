import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { SketchBorder } from '@/components/ui/SketchBorder';
import { AppText } from '@/components/ui/AppText';
import { colors, radius } from '@/theme';

type Props = {
  title: string;
  /** 예: "0/3" */
  counter?: string;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 펫 옆에 붙은 포스트잇 버튼 (Figma: Sticky 밥 주기 130:130, 쓰다듬기 130:135) */
export function StickyNote({ title, counter, onPress, disabled, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={counter ? `${title} ${counter}` : title}
      disabled={disabled || !onPress}
      onPress={() => {
        Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.note,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <AppText>{title}</AppText>
      <SketchBorder radius={radius.pill} />
      {counter ? (
        <AppText variant="callout" color="inkFaint">
          {counter}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  note: {
    width: 84,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: colors.butter,
    borderRadius: radius.pill,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.5,
  },
});
