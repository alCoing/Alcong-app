import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Polaroid } from '@/components/ui/Polaroid';
import { dateKey, formatShortDate } from '@/lib/date';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { formatTime } from '@/lib/time';
import { spacing } from '@/theme';
import type { DateListItem } from '@/types';

type Props = {
  item: DateListItem;
  onPress: () => void;
};

/**
 * 기록 목록의 데이트 카드: 대표 사진 폴라로이드, 날짜·시간, 거리·시간, 머문 곳 이름 몇 개.
 * 진행 중인 데이트는 "진행 중" 칩을 달고, 눌러서 진행 화면으로 간다.
 */
export function DateRecordCard({ item, onPress }: Props) {
  const active = item.status === 'ACTIVE';
  const when = item.endedAt
    ? `${formatTime(item.startedAt)} ~ ${formatTime(item.endedAt)}`
    : `${formatTime(item.startedAt)} 시작`;
  const day = formatShortDate(dateKey(item.startedAt));
  const places = item.placeNames.join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        day,
        when,
        active
          ? '진행 중'
          : `${formatDistance(item.distanceM)}, ${formatDuration(item.durationSec)}`,
        places,
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card rounded="cardLarge" style={styles.card}>
        <Polaroid
          image={item.coverPhoto}
          caption={item.photoCount > 0 ? `사진 ${item.photoCount}장` : '사진 없음'}
          size={104}
        />
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <AppText variant="cardTitle">{day}</AppText>
            {active ? (
              <Chip tone="pink" height={24} textVariant="footnote">
                진행 중
              </Chip>
            ) : null}
          </View>
          <AppText variant="callout" color="inkTertiary">
            {when}
          </AppText>
          {active ? null : (
            <AppText variant="callout">
              {formatDistance(item.distanceM)} · {formatDuration(item.durationSec)}
            </AppText>
          )}
          {places ? (
            <AppText variant="callout" color="inkSecondary" numberOfLines={2}>
              {places}
            </AppText>
          ) : null}
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
  },
  body: { flex: 1, gap: 2, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  pressed: { opacity: 0.7 },
});
