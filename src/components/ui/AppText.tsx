import { Text, type TextProps } from 'react-native';

import { colors, fontFamily, typography, type ColorToken, type TypographyToken } from '@/theme';

export type AppTextProps = TextProps & {
  /** 글자 크기 단계 (기본 body) */
  variant?: TypographyToken;
  /** 색상 토큰 (기본 ink) */
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
};

/** 앱 전체에서 쓰는 기본 텍스트. 손글씨 폰트와 색상 토큰을 적용합니다. */
export function AppText({ variant = 'body', color = 'ink', align, style, ...rest }: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: fontFamily.hand, color: colors[color], textAlign: align },
        typography[variant],
        style,
      ]}
    />
  );
}
