import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Polaroid } from '@/components/ui/Polaroid';
import { TextLink } from '@/components/ui/TextLink';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { resolveGuide } from '@/features/mascot/messages';
import { dateKey, formatShortDate } from '@/lib/date';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { spacing } from '@/theme';
import type { DateListItem } from '@/types';

/**
 * 가장 최근 데이트 한 개. 누르면 타임라인, "기록 전체 보기"는 기록 탭.
 * `item`: undefined면 불러오는 중(그리지 않음), null이면 한 번도 없음(마스코트 빈 상태).
 */
export function RecentDateCard({ item }: { item: DateListItem | null | undefined }) {
  if (item === undefined) return null;

  if (item === null) {
    const empty = resolveGuide('empty.dates');
    return <MascotGuide pose={empty.pose} text={empty.text} />;
  }

  const day = formatShortDate(dateKey(item.startedAt));
  const places = item.placeNames.join(' · ');

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <AppText variant="cardTitle">최근 데이트</AppText>
        <TextLink
          label="기록 전체 보기"
          variant="caption"
          onPress={() => router.navigate('/records')}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          `최근 데이트 ${day}`,
          `${formatDistance(item.distanceM)}, ${formatDuration(item.durationSec)}`,
          places,
        ]
          .filter(Boolean)
          .join(', ')}
        onPress={() => router.push({ pathname: '/date/[id]', params: { id: item.id } })}
        style={({ pressed }) => pressed && styles.pressed}>
        <Card rounded="cardLarge" style={styles.card}>
          <Polaroid
            image={item.coverPhoto}
            caption={item.photoCount > 0 ? `사진 ${item.photoCount}장` : '사진 없음'}
            size={104}
          />
          <View style={styles.body}>
            <AppText variant="cardTitle">{day}</AppText>
            <AppText variant="callout">
              {formatDistance(item.distanceM)} · {formatDuration(item.durationSec)}
            </AppText>
            {places ? (
              <AppText variant="callout" color="inkSecondary" numberOfLines={2}>
                {places}
              </AppText>
            ) : null}
          </View>
        </Card>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: 0.7 },
  card: { flexDirection: 'row', alignItems: 'center', padding: spacing.sm, gap: spacing.md },
  body: { flex: 1, gap: spacing.xxs },
});
