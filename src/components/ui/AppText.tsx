import { Text, type TextProps } from 'react-native';

import { colors, fontFamily, typography, type ColorToken, type TypographyToken } from '@/theme';

export type AppTextProps = TextProps & {
  /** 글자 크기 단계 (기본 body) */
  variant?: TypographyToken;
  /** 색상 토큰 (기본 ink) */
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
};

/** 이 크기 이상인 글자는 이미 커서 시스템 글자 확대를 조금만 따름 */
const LARGE_FONT = 26;

/**
 * 시스템 글자 크기 확대 상한.
 * Figma 고정 크기 카드(D+N, 코드 칸, 제목)가 넘치지 않으면서 본문은 충분히 커지도록 나눔.
 */
export const FONT_SCALE_MAX = { large: 1.2, normal: 1.5 } as const;

export function maxFontScaleFor(variant: TypographyToken) {
  return typography[variant].fontSize >= LARGE_FONT ? FONT_SCALE_MAX.large : FONT_SCALE_MAX.normal;
}

/** 앱 전체에서 쓰는 기본 텍스트. 손글씨 폰트와 색상 토큰을 적용합니다. */
export function AppText({
  variant = 'body',
  color = 'ink',
  align,
  style,
  maxFontSizeMultiplier,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? maxFontScaleFor(variant)}
      style={[
        { fontFamily: fontFamily.hand, color: colors[color], textAlign: align },
        typography[variant],
        style,
      ]}
    />
  );
}
