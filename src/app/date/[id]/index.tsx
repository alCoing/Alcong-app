import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextLink } from '@/components/ui/TextLink';
import { PhotoViewer } from '@/features/date/components/PhotoViewer';
import { StatBox } from '@/features/date/components/StatBox';
import { Timeline } from '@/features/date/components/Timeline';
import { useDateDetail, useRemoveDate } from '@/features/date/hooks/useDates';
import { buildTimeline, dateStats, sortedPhotos } from '@/features/date/timeline';
import { now } from '@/lib/clock';
import { dateKey, formatShortDate } from '@/lib/date';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { colors, spacing } from '@/theme';
import type { DatePhoto } from '@/types';

/**
 * 데이트 상세 타임라인: 하루를 장소 → 사진 → 장소 순으로 이어 보고, 지도로 보거나 지운다.
 * 아직 진행 중인 데이트는 진행 화면으로 이어 준다.
 */
export default function DateTimelineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const remove = useRemoveDate();
  // 지운 뒤에는 상세를 다시 불러오지 않는다 (지워진 데이트라 "없음" 오류가 잠깐 비치지 않게)
  const {
    data: detail,
    isError,
    refetch,
    isRefetching,
  } = useDateDetail(remove.isSuccess ? undefined : id);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const items = useMemo(() => (detail ? buildTimeline(detail) : []), [detail]);
  const photos = useMemo(() => sortedPhotos(detail?.photos ?? []), [detail]);

  if (isError) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="데이트" back />
        <ErrorState
          title="데이트를 불러오지 못했어요"
          retrying={isRefetching}
          onRetry={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  if (!detail) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="데이트" back />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const { session } = detail;
  const active = session.status === 'ACTIVE';
  const stats = dateStats(detail, now());

  const onDelete = async () => {
    try {
      await remove.mutateAsync(session.id);
      // 이 데이트를 보던 화면(요약, 타임라인)으로 돌아가지 않고 기록 목록으로 간다
      router.replace('/records');
    } catch {
      setConfirmOpen(false);
      Alert.alert('지우지 못했어요', '잠시 뒤에 다시 해 주세요.');
    }
  };

  const openPhoto = (photo: DatePhoto) => {
    const at = photos.findIndex((p) => p.id === photo.id);
    if (at >= 0) setViewerIndex(at);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title={formatShortDate(dateKey(session.startedAt))}
        back
        right={
          active ? undefined : (
            <TextLink label="삭제" color="inkSecondary" onPress={() => setConfirmOpen(true)} />
          )
        }
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {active ? (
          <Card rounded="cardLarge" style={styles.activeCard}>
            <AppText variant="cardTitle">아직 진행 중인 데이트예요</AppText>
            <AppText variant="callout" color="inkSecondary">
              끝내고 나면 길과 머문 곳이 정리돼요.
            </AppText>
            <Button
              label="진행 화면으로"
              size="medium"
              onPress={() => router.push('/date/active')}
            />
          </Card>
        ) : null}

        {!active && !session.summary ? (
          <AppText color="inkTertiary">길을 정리하고 있어요. 잠시만요.</AppText>
        ) : null}

        <View style={styles.stats}>
          <StatBox label="이동 거리" value={formatDistance(stats.distanceM)} />
          <StatBox label="데이트 시간" value={formatDuration(stats.durationSec)} />
        </View>
        <View style={styles.stats}>
          <StatBox label="머문 곳" value={`${stats.stayCount}곳`} />
          <StatBox label="사진" value={`${stats.photoCount}장`} />
        </View>

        <Button
          label="지도로 보기"
          onPress={() => router.push({ pathname: '/date/[id]/map', params: { id: session.id } })}
        />

        {items.length > 0 ? (
          <View style={styles.timeline}>
            <Timeline items={items} onPressPhoto={openPhoto} />
          </View>
        ) : (
          <AppText color="inkTertiary" align="center" style={styles.empty}>
            {active
              ? '머문 곳과 사진은 데이트가 끝나면 정리돼요.'
              : '기록된 머문 곳과 사진이 없어요.'}
          </AppText>
        )}
      </ScrollView>

      <ConfirmDialog
        open={confirmOpen}
        title="이 데이트를 지울까요?"
        body="길과 머문 곳, 올린 사진이 모두 지워지고 상대에게서도 사라져요."
        confirmLabel="지우기"
        loading={remove.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={onDelete}
      />

      <PhotoViewer photos={photos} index={viewerIndex} onClose={() => setViewerIndex(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.sm, paddingBottom: spacing.xxxl },
  stats: { flexDirection: 'row', gap: spacing.sm },
  activeCard: { padding: spacing.md, gap: spacing.xs },
  timeline: { marginTop: spacing.sm },
  empty: { paddingVertical: spacing.xl },
});
