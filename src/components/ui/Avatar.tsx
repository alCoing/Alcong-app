import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, type ColorToken } from '@/theme';

type Props = {
  /** 이름 — 사진이 없으면 첫 글자를 보여 줌 */
  name: string;
  photo?: ImageSource | string | null;
  /** 지름 (설정 32, 주제 기록 22) */
  size?: number;
  /** 사진이 없을 때 배경. 나 primaryPale, 상대 primaryLight (Figma 138:398) */
  tone?: Extract<ColorToken, 'primaryPale' | 'primaryLight'>;
  style?: StyleProp<ViewStyle>;
};

/** 동그란 프로필 (Figma 143:8: 32, 연한 핑크 + 텍스처, 이름 첫 글자) */
export function Avatar({ name, photo, size = 32, tone = 'primaryPale', style }: Props) {
  return (
    <View
      accessibilityLabel={`${name} 프로필`}
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors[tone] },
        style,
      ]}>
      {photo ? (
        <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <>
          <PencilTexture />
          <AppText variant={size >= 30 ? 'label' : 'footnote'}>{[...name][0] ?? ''}</AppText>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
});
