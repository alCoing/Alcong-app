import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors } from '@/theme';

type Props = {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

const THUMB_OFF = 3;
const THUMB_ON = 23;

/** 켜기/끄기 스위치 (Figma 143:33 켬, 143:48 끔: 48×28, 켬은 핑크 + 텍스처) */
export function Toggle({ value, onChange, disabled, accessibilityLabel }: Props) {
  const x = useSharedValue(value ? THUMB_ON : THUMB_OFF);

  useEffect(() => {
    x.value = withTiming(value ? THUMB_ON : THUMB_OFF, { duration: 160 });
  }, [value, x]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        Haptics.selectionAsync();
        onChange(!value);
      }}
      style={[styles.track, value && styles.trackOn, disabled && styles.disabled]}>
      {value ? <PencilTexture /> : null}
      <Animated.View style={[styles.thumb, thumbStyle]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  trackOn: {
    backgroundColor: colors.primary,
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  disabled: {
    opacity: 0.5,
  },
});
