import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { ColorToken, TypographyToken } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: TypographyToken;
  color?: ColorToken;
  /** 밑줄 (기본 true) */
  underline?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 밑줄 글자 링크 (Figma "다른 계정으로 로그인" 136:45: 16, inkSecondary, 밑줄) */
export function TextLink({
  label,
  onPress,
  variant = 'label',
  color = 'inkSecondary',
  underline = true,
  style,
}: Props) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, style]}>
      <AppText variant={variant} color={color} style={underline ? styles.underline : undefined}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
