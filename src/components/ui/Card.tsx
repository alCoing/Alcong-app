import { View, type ViewProps } from 'react-native';

import { SketchBorder } from '@/components/ui/SketchBorder';
import { colors, radius, type ColorToken } from '@/theme';

type Props = ViewProps & {
  /** 모서리 (기본 card 10). 폴라로이드 3, 메모 4, 큰 카드 12 등 */
  rounded?: keyof typeof radius;
  /** 배경 (기본 surface) */
  background?: ColorToken;
};

/** 흰 면 + 연한 외곽선 카드 (Figma: Today Topic, D-day Cover, Mood Note) */
export function Card({
  rounded = 'card',
  background = 'surface',
  style,
  children,
  ...rest
}: Props) {
  return (
    <View
      {...rest}
      style={[{ borderRadius: radius[rounded], backgroundColor: colors[background] }, style]}>
      {children}
      <SketchBorder radius={radius[rounded]} />
    </View>
  );
}
