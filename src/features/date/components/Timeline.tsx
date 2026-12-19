import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { formatTime } from '@/lib/time';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { DatePhoto } from '@/types';

import type { MoveItem, PhotosItem, StayItem, TimelineItem } from '../timeline';

type Props = {
  items: TimelineItem[];
  onPressPhoto: (photo: DatePhoto) => void;
};

const RAIL = 28;
const DOT_TOP = 12;

/**
 * 하루를 세로로 이어 보는 타임라인 (장소 → 사진 → 장소).
 * 왼쪽 세로선에 점을 찍고, 오른쪽에 머문 곳 카드 / 이동 한 줄 / 사진 가로 줄을 놓는다.
 */
export function Timeline({ items, onPressPhoto }: Props) {
  return (
    <View>
      {items.map((item, i) => (
        <View key={item.id} style={styles.row}>
          <Rail kind={item.type} first={i === 0} last={i === items.length - 1} />
          <View style={styles.content}>
            {item.type === 'stay' ? <StayCard item={item} /> : null}
            {item.type === 'move' ? <MoveLine item={item} /> : null}
            {item.type === 'photos' ? <PhotoRow item={item} onPressPhoto={onPressPhoto} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function Rail({
  kind,
  first,
  last,
}: {
  kind: TimelineItem['type'];
  first: boolean;
  last: boolean;
}) {
  // 이어지는 세로선: 첫 점 위와 마지막 점 아래는 그리지 않는다
  const line = last
    ? { top: first ? DOT_TOP : 0, height: first ? 0 : DOT_TOP }
    : { top: first ? DOT_TOP : 0, bottom: 0 };
  return (
    <View style={styles.rail} importantForAccessibility="no-hide-descendants">
      <View style={[styles.line, line]} />
      <View
        style={[
          styles.dot,
          kind === 'stay' ? styles.dotStay : null,
          kind === 'photos' ? styles.dotPhoto : null,
          kind === 'move' ? styles.dotMove : null,
        ]}
      />
    </View>
  );
}

function StayCard({ item }: { item: StayItem }) {
  return (
    <Card
      rounded="card"
      style={styles.stayCard}
      accessibilityLabel={`${item.name}, ${formatTime(item.startedAt)}부터 ${formatTime(item.endedAt)}까지, ${formatDuration(item.durationSec)}`}>
      <AppText variant="cardTitle" numberOfLines={2}>
        {item.name}
      </AppText>
      <AppText variant="callout" color="inkTertiary">
        {formatTime(item.startedAt)} ~ {formatTime(item.endedAt)} ·{' '}
        {formatDuration(item.durationSec)}
      </AppText>
    </Card>
  );
}

function MoveLine({ item }: { item: MoveItem }) {
  return (
    <AppText variant="callout" color="inkTertiary" style={styles.move}>
      이동 {formatDistance(item.distanceM)} · {formatDuration(item.durationSec)}
    </AppText>
  );
}

function PhotoRow({
  item,
  onPressPhoto,
}: {
  item: PhotosItem;
  onPressPhoto: (photo: DatePhoto) => void;
}) {
  return (
    <View style={styles.photos}>
      <AppText variant="callout" color="inkSecondary">
        {item.during === 'move' ? '이동하며 찍은 사진' : '여기서 찍은 사진'} {item.photos.length}장
      </AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.thumbs}>
        {item.photos.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${formatTime(p.takenAt)}에 찍은 사진${p.locationEstimated ? ', 위치 추정' : ''}`}
            onPress={() => onPressPhoto(p)}
            style={[styles.thumb, p.locationEstimated && styles.thumbEstimated]}>
            <Image source={p.uri} style={styles.thumbImage} contentFit="cover" transition={150} />
            {p.locationEstimated ? (
              <View style={styles.badge}>
                <AppText variant="footnote" color="white">
                  추정
                </AppText>
              </View>
            ) : null}
            {p.lat === null || p.lng === null ? (
              <View style={[styles.badge, styles.badgeLost]}>
                <AppText variant="footnote" color="white">
                  위치 없음
                </AppText>
              </View>
            ) : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const THUMB = 84;

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rail: { width: RAIL },
  line: {
    position: 'absolute',
    left: RAIL / 2 - 1,
    width: 2,
    backgroundColor: colors.disabledLine,
  },
  dot: {
    position: 'absolute',
    top: DOT_TOP,
    left: RAIL / 2 - 4,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.disabledLine,
  },
  dotStay: {
    top: DOT_TOP - 3,
    left: RAIL / 2 - 7,
    width: 14,
    height: 14,
    backgroundColor: colors.butter,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  dotPhoto: { backgroundColor: colors.primary },
  dotMove: { backgroundColor: colors.disabledLine },
  content: { flex: 1, paddingBottom: spacing.sm },
  stayCard: { padding: spacing.sm, gap: 2 },
  move: { paddingVertical: 2 },
  photos: { gap: spacing.xxs },
  thumbs: { gap: spacing.xs, paddingVertical: 2 },
  thumb: {
    width: THUMB,
    height: THUMB,
    padding: 4,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.polaroid,
  },
  thumbEstimated: { borderStyle: 'dashed', borderColor: colors.primary },
  thumbImage: { flex: 1, backgroundColor: colors.canvas },
  badge: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
  },
  badgeLost: { backgroundColor: colors.inkTertiary },
});
