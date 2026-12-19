import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateMap } from '@/components/map/DateMap';
import type { MapMarker } from '@/components/map/types';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useEndDateFlow } from '@/features/date/hooks/useDateFlow';
import { useActiveDate, useDateDetail } from '@/features/date/hooks/useDates';
import { useLiveTrack } from '@/features/date/store';
import { StatBox } from '@/features/date/components/StatBox';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { useMascotGuide } from '@/features/mascot/useMascotGuide';
import { useNow } from '@/hooks/useNow';
import { formatDistance, formatElapsed } from '@/lib/dateFormat';
import { pathLengthMeters } from '@/lib/geo';
import { colors, radius, spacing } from '@/theme';

/** 데이트 진행 중 화면: 경과 시간, 이동 거리, 지금까지의 경로 */
export default function DateActiveScreen() {
  const { data: active, isPending } = useActiveDate();
  const { data: detail } = useDateDetail(active?.id);
  const partnerName = usePartnerName();
  const nowTs = useNow(1000);
  const endFlow = useEndDateFlow();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const guide = useMascotGuide('date.inProgress');
  const livePoints = useLiveTrack((s) => s.points);
  const trackError = useLiveTrack((s) => s.error);

  // 상대가 끝냈거나 이미 끝난 데이트면 이 화면에 머물 이유가 없음
  const lastId = useRef<string | null>(null);
  useEffect(() => {
    if (active) lastId.current = active.id;
    else if (!isPending && !endFlow.pending) {
      const id = lastId.current;
      if (id) router.replace({ pathname: '/date/summary/[id]', params: { id } });
      else router.replace('/');
    }
  }, [active, isPending, endFlow.pending]);

  const path = useMemo(
    () => livePoints.map((p) => ({ latitude: p.lat, longitude: p.lng })),
    [livePoints],
  );
  const markers = useMemo<MapMarker[]>(() => {
    const out: MapMarker[] = [];
    const last = path[path.length - 1];
    if (last) out.push({ id: 'current', kind: 'current', ...last });
    for (const ph of detail?.photos ?? []) {
      if (ph.lat !== null && ph.lng !== null) {
        out.push({
          id: ph.id,
          kind: 'photo',
          latitude: ph.lat,
          longitude: ph.lng,
          thumbnailUri: ph.uri,
        });
      }
    }
    return out;
  }, [path, detail?.photos]);

  if (!active) return <SafeAreaView style={styles.container} />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.top}>
        <AppText color="inkTertiary" align="center">
          {active.startedBy === 'partner' ? `${partnerName}님과 함께 기록 중` : '데이트 기록 중'}
        </AppText>
        <AppText variant="hero" align="center">
          {formatElapsed(nowTs - active.startedAt)}
        </AppText>
        <View style={styles.stats}>
          <StatBox label="이동 거리" value={formatDistance(pathLengthMeters(path))} />
          <StatBox label="사진" value={`${detail?.photos.length ?? 0}장`} />
        </View>
        {trackError ? (
          <AppText variant="caption" color="primary" align="center">
            {trackError}
          </AppText>
        ) : guide.visible ? (
          <MascotGuide {...guide.props} />
        ) : null}
      </View>

      <View style={styles.mapWrap}>
        <DateMap path={path} markers={markers} style={styles.map} />
      </View>

      <View style={styles.bottom}>
        <Button
          label="데이트 끝내기"
          loading={endFlow.pending}
          onPress={() => setConfirmOpen(true)}
        />
      </View>

      <ConfirmDialog
        open={confirmOpen}
        title="데이트를 끝낼까요?"
        body="지금까지의 길과 사진을 모아서 정리해 둘게요."
        confirmLabel="끝내기"
        loading={endFlow.pending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          await endFlow.run(active);
          setConfirmOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  top: { paddingHorizontal: spacing.screen, paddingTop: spacing.md, gap: spacing.xs },
  stats: { flexDirection: 'row', gap: spacing.sm },
  mapWrap: {
    flex: 1,
    marginHorizontal: spacing.screen,
    marginVertical: spacing.sm,
    borderRadius: radius.cardLarge,
    overflow: 'hidden',
  },
  map: { flex: 1 },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md },
});
