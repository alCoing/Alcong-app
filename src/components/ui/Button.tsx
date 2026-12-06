import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, radius, type ColorToken, type TypographyToken } from '@/theme';

export type ButtonVariant = 'primary' | 'soft' | 'kakao' | 'apple' | 'outline';
export type ButtonSize = 'large' | 'login' | 'half' | 'medium' | 'sheet' | 'dialog' | 'pill';

const VARIANT: Record<ButtonVariant, { bg: ColorToken; text: ColorToken; texture: boolean }> = {
  /** 핑크 + 연필 텍스처 (그리기 →, 연결하기, 다음) */
  primary: { bg: 'primary', text: 'white', texture: true },
  /** 연한 핑크 + 텍스처, 검정 글자 (콕 찌르기 138:171) */
  soft: { bg: 'primaryLight', text: 'ink', texture: true },
  /** 카카오 노랑 + 텍스처 */
  kakao: { bg: 'kakao', text: 'ink', texture: true },
  /** 검정 + 텍스처 */
  apple: { bg: 'apple', text: 'white', texture: true },
  /** 흰 면 (Google로 시작하기) */
  outline: { bg: 'surface', text: 'ink', texture: false },
};

const SIZE: Record<
  ButtonSize,
  { height?: number; radius: number; paddingHorizontal: number; text: TypographyToken }
> = {
  /** 화면 하단 주요 버튼 (Figma 362×54, r16, 글자 20 — 연결하기, 다음) */
  large: { height: 54, radius: radius.buttonLarge, paddingHorizontal: 20, text: 'button' },
  /** 로그인 버튼 (Figma 322×52, r14, 글자 20) */
  login: { height: 52, radius: radius.button, paddingHorizontal: 20, text: 'button' },
  /** 카드 안에 두 개 나란히 (Figma 154×54 — 코드 복사, 링크 공유) */
  half: { height: 54, radius: radius.buttonLarge, paddingHorizontal: 12, text: 'button' },
  /** 캔버스 아래 제출 버튼 (Figma 131:122: 362×48, r14) */
  medium: { height: 48, radius: radius.button, paddingHorizontal: 20, text: 'button' },
  /** 바텀시트 저장 버튼 (Figma 354×52, r14, 글자 18) */
  sheet: { height: 52, radius: radius.button, paddingHorizontal: 20, text: 'input' },
  /** 다이얼로그 버튼 두 개 (Figma 136×50, r14, 글자 18) */
  dialog: { height: 50, radius: radius.button, paddingHorizontal: 12, text: 'input' },
  /** 카드 안 알약 버튼 (Figma "그리기 →": 패딩 18×10, r20, 글자 17) */
  pill: { radius: radius.pill, paddingHorizontal: 18, text: 'body' },
};

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  /** 가로를 부모에 꽉 채움 (large, medium 기본 true) */
  fullWidth?: boolean;
  /** 라벨 왼쪽 아이콘 */
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  fullWidth = size !== 'pill',
  icon,
  style,
}: ButtonProps) {
  const v = VARIANT[variant];
  const s = SIZE[size];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={() => {
        Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          height: s.height,
          paddingVertical: s.height ? 0 : 10,
          paddingHorizontal: s.paddingHorizontal,
          borderRadius: s.radius,
          backgroundColor: colors[v.bg],
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {v.texture && !disabled ? <PencilTexture /> : null}
      {loading ? (
        <ActivityIndicator color={colors[v.text]} />
      ) : (
        <View style={styles.content}>
          {icon}
          <AppText variant={s.text} color={disabled ? 'inkFaint' : v.text} numberOfLines={1}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  /** Figma Button/dis (136:66): 회색 면, 1.5 외곽선, 텍스처 없음 */
  disabled: {
    backgroundColor: colors.disabled,
    borderColor: colors.disabledLine,
    borderWidth: borderWidth.dashed,
  },
});
