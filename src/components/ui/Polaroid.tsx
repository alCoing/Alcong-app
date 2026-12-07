import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, radius } from '@/theme';

type Props = {
  /** 그림 이미지. 없으면 빈 칸 */
  image?: ImageSource | string | null;
  caption: string;
  /** 오른쪽 아래 날짜 (예: 26.11.20) */
  date?: string;
  /** 정사각형 한 변 (Figma 170) */
  size?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * 폴라로이드 사진 카드 (Figma: Partner Drawing Polaroid 130:156).
 * 비율: 바깥 170 → 안쪽 그림 영역 146×110, 여백 11.
 */
export function Polaroid({ image, caption, date, size = 170, onPress, style }: Props) {
  const scale = size / 170;
  const inset = 11 * scale;

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[caption.trim() || '폴라로이드', date].filter(Boolean).join(', ')}
      style={[styles.frame, { width: size, height: size, padding: inset }, style]}>
      <View style={[styles.photo, { height: 110 * scale }]}>
        {image ? (
          <Image source={image} style={styles.image} contentFit="contain" transition={150} />
        ) : null}
      </View>
      <View style={styles.footer}>
        <AppText numberOfLines={1} style={styles.caption}>
          {caption}
        </AppText>
        {date ? (
          <AppText variant="footnote" color="inkSecondary">
            {date}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.polaroid,
  },
  photo: {
    backgroundColor: colors.canvas,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    padding: 9,
  },
  image: {
    flex: 1,
  },
  footer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  caption: {
    flexShrink: 1,
  },
});
