import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateMap } from '@/components/map/DateMap';
import type { MapMarker } from '@/components/map/types';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { StatBox } from '@/features/date/components/StatBox';
import { useEnsureNotebookDraft } from '@/features/notebook/hooks/useNotebook';
import { useDateDetail } from '@/features/date/hooks/useDates';
import { countPhotos, usePhotoScan } from '@/features/date/photos/usePhotoScan';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { useMascotGuide } from '@/features/mascot/useMascotGuide';
import { formatDate, dateKey } from '@/lib/date';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { colors, radius, spacing } from '@/theme';

/** 데이트 종료 요약: 거리·시간·머문 곳·사진, 지도 미리보기, 마스코트 축하 */
export default function DateSummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: detail, isError, refetch, isRefetching } = useDateDetail(id);

  const summary = detail?.session.summary ?? null;
  const scan = usePhotoScan(detail?.session ?? null);
  const foundPhotos = countPhotos(scan.count, detail?.photos ?? []);
  const guide = useMascotGuide('date.ended', {}, !!detail);
  const ensureDraft = useEnsureNotebookDraft();

  /** 수첩 초안이 없으면 만들고 그 페이지를 수첩 탭에서 연다 */
  const openNotebook = (dateId: string) =>
    ensureDraft.mutate(dateId, {
      onSuccess: (page) =>
        router.replace({ pathname: '/notebook', params: { page: page.id, t: String(Date.now()) } }),
      onError: () => Alert.alert('수첩을 열지 못했어요', '잠시 뒤에 다시 해 주세요.'),
    });

  const path = useMemo(
    () => (summary?.simplifiedPath ?? []).map((p) => ({ latitude: p.lat, longitude: p.lng })),
    [summary],
  );
  const markers = useMemo<MapMarker[]>(() => {
    if (!detail) return [];
    const stays = detail.stays.map<MapMarker>((s) => ({
      id: s.id,
      kind: 'stay',
      latitude: s.lat,
      longitude: s.lng,
      label: s.placeName ?? '머문 곳',
    }));
    const photos = detail.photos.flatMap<MapMarker>((p) =>
      p.lat !== null && p.lng !== null
        ? [{ id: p.id, kind: 'photo', latitude: p.lat, longitude: p.lng, thumbnailUri: p.uri }]
        : [],
    );
    return [...stays, ...photos];
  }, [detail]);

  if (isError) {
    return (
      <SafeAreaView style={styles.container}>
        <ErrorState
          title="요약을 불러오지 못했어요"
          retrying={isRefetching}
          onRetry={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppText variant="pageTitle">오늘 데이트 끝!</AppText>
        {detail ? (
          <AppText color="inkTertiary">{formatDate(dateKey(detail.session.startedAt))}</AppText>
        ) : null}

        {guide.visible ? <MascotGuide {...guide.props} /> : null}

        {detail && !summary ? (
          <AppText color="inkTertiary">길을 정리하고 있어요. 잠시만요.</AppText>
        ) : null}

        <View style={styles.stats}>
          <StatBox label="이동 거리" value={summary ? formatDistance(summary.distanceM) : '-'} />
          <StatBox
            label="데이트 시간"
            value={summary ? formatDuration(summary.durationSec) : '-'}
          />
        </View>
        <View style={styles.stats}>
          <StatBox label="머문 곳" value={summary ? `${summary.stayCount}곳` : '-'} />
          <StatBox
            label="사진"
            value={summary ? `${Math.max(summary.photoCount, foundPhotos)}장` : '-'}
          />
        </View>

        <View style={styles.mapWrap}>
          <DateMap path={path} markers={markers} style={styles.map} />
        </View>
      </ScrollView>
      <View style={styles.bottom}>
        {detail ? (
          <Button
            label={scan.count ? `찍은 사진 올리기 (${scan.count}장 찾음)` : '찍은 사진 올리기'}
            onPress={() =>
              router.push({ pathname: '/date/photos/[id]', params: { id: detail.session.id } })
            }
          />
        ) : null}
        {detail ? (
          <Button
            label="수첩에 남기기"
            variant="soft"
            loading={ensureDraft.isPending}
            onPress={() => openNotebook(detail.session.id)}
          />
        ) : null}
        {detail ? (
          <Button
            label="타임라인 보기"
            variant="outline"
            onPress={() =>
              router.push({ pathname: '/date/[id]', params: { id: detail.session.id } })
            }
          />
        ) : null}
        <Button
          label="홈으로"
          variant={detail ? 'outline' : 'primary'}
          onPress={() => router.replace('/')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.screen, gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.sm },
  mapWrap: { height: 260, borderRadius: radius.cardLarge, overflow: 'hidden' },
  map: { flex: 1 },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md, gap: spacing.xs },
});
