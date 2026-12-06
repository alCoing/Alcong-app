import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { borderWidth, colors, radius } from '@/theme';

type Props = {
  /** 카드 폭 (Figma 그림 기록 172, 주제 기록 129) */
  width: number;
  image: string | null;
  /** 아바타 글자에 쓸 이름 */
  name: string;
  /** 아바타 옆 이름 ("나", 애칭) */
  label: string;
  /** 오른쪽 아래 (날짜, 시각) */
  caption?: string;
  /** 나 primaryPale, 상대 primaryLight */
  tone?: 'primaryPale' | 'primaryLight';
  /** 그림이 없을 때 칸 안에 보여 줄 것 */
  placeholder?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * 보낸 사람이 적힌 폴라로이드 (Figma 138:560: 172×222, 그림 정사각형, 여백 9).
 * 아래에 아바타 26 + 이름 + 날짜. 폭에 맞춰 비율을 유지합니다.
 */
export function SignedPolaroid({
  width,
  image,
  name,
  label,
  caption,
  tone = 'primaryPale',
  placeholder,
  onPress,
  accessibilityLabel,
  style,
}: Props) {
  const scale = width / 172;
  const inset = Math.round(9 * scale);
  const photo = width - inset * 2;

  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width, padding: inset, gap: Math.round(8 * scale) },
        pressed && styles.pressed,
        style,
      ]}>
      <View style={[styles.photo, { width: photo, height: photo }]}>
        {image ? (
          <Image
            source={image}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={150}
          />
        ) : (
          placeholder
        )}
      </View>
      <View style={[styles.footer, { paddingBottom: Math.round(18 * scale) }]}>
        <Avatar name={name} size={Math.round(26 * scale)} tone={tone} />
        <AppText
          variant={scale < 0.9 ? 'footnote' : 'label'}
          numberOfLines={1}
          style={styles.label}>
          {label}
        </AppText>
        {caption ? (
          <AppText variant="footnote" color="inkSecondary">
            {caption}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.note,
  },
  photo: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.photo,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
});
