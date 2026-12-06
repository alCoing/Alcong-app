import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { josa } from '@/lib/text';
import { borderWidth, colors, radius } from '@/theme';
import type { Drawing } from '@/types';

import { formatShortDate } from '../format';

type Props = {
  drawing: Drawing;
  /** 카드 폭 (Figma 172) */
  width: number;
  /** 아바타 글자에 쓸 이름 */
  authorName: string;
  /** 카드에 보이는 이름 ("나", 애칭) */
  authorLabel: string;
  onPress: () => void;
};

/**
 * 그림 기록 폴라로이드 (Figma 138:560: 172×222, 그림 152 정사각형, 여백 9).
 * 아래에 보낸 사람(아바타 26 + 이름)과 날짜.
 */
export function DrawingCard({ drawing, width, authorName, authorLabel, onPress }: Props) {
  const inset = 9;
  const photo = width - inset * 2;
  const mine = drawing.author === 'me';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${mine ? '내가' : josa(authorLabel, '이', '가')} 보낸 그림, ${formatShortDate(drawing.createdAt)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width, padding: inset }, pressed && styles.pressed]}>
      <View style={[styles.photo, { width: photo, height: photo }]}>
        <Image
          source={drawing.image}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={150}
          recyclingKey={drawing.id}
        />
      </View>
      <View style={styles.footer}>
        <Avatar name={authorName} size={26} tone={mine ? 'primaryPale' : 'primaryLight'} />
        <AppText variant="label" numberOfLines={1} style={styles.name}>
          {authorLabel}
        </AppText>
        <AppText variant="footnote" color="inkSecondary">
          {formatShortDate(drawing.createdAt)}
        </AppText>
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
    gap: 8,
  },
  photo: {
    overflow: 'hidden',
    backgroundColor: colors.photo,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 18,
  },
  name: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
});
