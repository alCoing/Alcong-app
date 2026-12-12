import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { SketchBorder } from '@/components/ui/SketchBorder';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { colors, type ColorToken, type TypographyToken } from '@/theme';

type Tone = 'plain' | 'warm' | 'pink' | 'pinkTexture' | 'green';

const TONE: Record<Tone, { bg: ColorToken; text: ColorToken; texture: boolean }> = {
  /** 흰색 (커플 칩, "기록 ›") */
  plain: { bg: 'surface', text: 'ink', texture: false },
  /** 따뜻한 흰색 (날짜 칩, 캔버스 주제 태그) */
  warm: { bg: 'surfaceWarm', text: 'ink', texture: false },
  /** 연한 핑크 (홈 🔥 스탬프) */
  pink: { bg: 'primarySoft', text: 'ink', texture: false },
  /** 중간 핑크 + 텍스처 ("5일 연속", 상대 이름 칩) */
  pinkTexture: { bg: 'primaryLight', text: 'ink', texture: true },
  /** 초록 + 텍스처, 흰 글자 (레벨 "Lv.3 아기") */
  green: { bg: 'leaf', text: 'white', texture: true },
};

type Props = {
  children: ReactNode;
  tone?: Tone;
  /** 높이 (Figma: 22~30) — 모서리는 높이의 절반 */
  height?: number;
  textVariant?: TypographyToken;
  /** 누를 수 있는 칩 ("기록 ›") */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** 알약 모양 라벨 (Figma: 날짜 칩 130:100, 🔥 스탬프 130:119, 기록 › 131:32, 레벨 131:288) */
export function Chip({
  children,
  tone = 'plain',
  height = 28,
  textVariant = 'label',
  onPress,
  style,
}: Props) {
  const t = TONE[tone];

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      hitSlop={6}
      style={({ pressed }) => [
        styles.chip,
        { height, borderRadius: height / 2, backgroundColor: colors[t.bg] },
        pressed && styles.pressed,
        style,
      ]}>
      {t.texture ? <PencilTexture /> : null}
      <SketchBorder radius={height / 2} strokeWidth={1.4} />
      {typeof children === 'string' ? (
        <AppText variant={textVariant} color={t.text} numberOfLines={1}>
          {children}
        </AppText>
      ) : (
        children
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.7,
  },
});
