import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateMap } from '@/components/map/DateMap';
import type { MapSelection } from '@/components/map/types';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { PhotoStrip } from '@/features/date/components/PhotoStrip';
import { PhotoViewer } from '@/features/date/components/PhotoViewer';
import { useDateDetail } from '@/features/date/hooks/useDates';
import {
  buildPhotoMarkers,
  buildRouteSegments,
  buildStayMarkers,
  photosOfSelection,
  sortStays,
  stayDurationSec,
  stayName,
  staysOfSelection,
  unlocatedPhotos,
} from '@/features/date/mapData';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { useMascotGuide } from '@/features/mascot/useMascotGuide';
import { dateKey, formatShortDate } from '@/lib/date';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { formatTime } from '@/lib/time';
import { colors, spacing } from '@/theme';
import type { DatePhoto } from '@/types';

/** 하단 패널이 화면에서 차지하는 비율 */
const PANEL_RATIO = 0.42;

type PhotoGroup = { title: string; photos: DatePhoto[] };

/**
 * 데이트 지도: 경로(나·상대 색 구분), 머문 곳, 사진 핀을 그리고 아래 패널에서 목록을 본다.
 * 지도를 못 그리는 환경(키 없음, 웹)에서도 패널의 목록과 사진 보기는 그대로 동작한다.
 */
export default function DateMapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: detail, isError, refetch, isRefetching } = useDateDetail(id);
  const { height: windowHeight } = useWindowDimensions();
  const partnerName = usePartnerName();

  const [highlighted, setHighlighted] = useState<string[]>([]);
  const [group, setGroup] = useState<PhotoGroup | null>(null);
  const [focus, setFocus] = useState<{ latitude: number; longitude: number; nonce: number } | null>(
    null,
  );
  const [viewer, setViewer] = useState<{ photos: DatePhoto[]; index: number } | null>(null);

  const stays = useMemo(() => sortStays(detail?.stays ?? []), [detail]);
  const routes = useMemo(
    () =>
      detail
        ? buildRouteSegments(detail).map((r) => ({
            id: r.id,
            coordinates: r.coordinates,
            color: r.author === 'me' ? colors.primary : colors.routePartner,
          }))
        : [],
    [detail],
  );
  const markers = useMemo(
    () => (detail ? [...buildStayMarkers(detail.stays), ...buildPhotoMarkers(detail.photos)] : []),
    [detail],
  );
  const lost = useMemo(() => unlocatedPhotos(detail?.photos ?? []), [detail]);
  const hasPhotoPins = markers.some((m) => m.kind === 'photo');
  const guide = useMascotGuide('tip.photoPins', {}, hasPhotoPins);

  // 목록 행의 세로 위치 (마커를 누르면 그 행으로 스크롤)
  const scrollRef = useRef<ScrollViewInstance>(null);
  const listY = useRef(0);
  const rowY = useRef<Record<string, number>>({});
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (scrollTimer.current && clearTimeout(scrollTimer.current)), []);

  const scrollToStay = useCallback((stayId: string) => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    // 사진 묶음이 사라지는 등 배치가 바뀐 뒤의 위치를 쓰려고 잠깐 기다린다
    scrollTimer.current = setTimeout(() => {
      const y = rowY.current[stayId];
      if (y !== undefined) scrollRef.current?.scrollTo({ y: listY.current + y - spacing.xs });
    }, 60);
  }, []);

  const onSelect = (selection: MapSelection) => {
    const photos = photosOfSelection(selection, detail?.photos ?? []);
    const stayIds = staysOfSelection(selection);
    setHighlighted(stayIds);
    if (photos.length > 0) {
      setGroup({
        title: selection.clustered
          ? `이 근처에서 찍은 사진 ${photos.length}장`
          : '이 자리에서 찍은 사진',
        photos,
      });
    } else {
      setGroup(null);
    }
    if (stayIds.length > 0) scrollToStay(stayIds[0]);
  };

  const onPressStay = (stayId: string, latitude: number, longitude: number) => {
    setHighlighted([stayId]);
    setGroup(null);
    setFocus({ latitude, longitude, nonce: (focus?.nonce ?? 0) + 1 });
  };

  if (isError) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="데이트 지도" back />
        <ErrorState
          title="지도를 불러오지 못했어요"
          retrying={isRefetching}
          onRetry={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  if (!detail) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="데이트 지도" back />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const summary = detail.session.summary;
  const empty = markers.length === 0 && routes.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="데이트 지도"
        back
        right={<Chip tone="warm">{formatShortDate(dateKey(detail.session.startedAt))}</Chip>}
      />

      <View style={styles.mapWrap}>
        <DateMap
          routes={routes}
          markers={markers}
          highlightedIds={highlighted}
          focus={focus}
          onSelect={onSelect}
          style={styles.map}
        />
        {guide.visible ? (
          <MascotGuide {...guide.props} variant="toast" bottomOffset={spacing.sm} />
        ) : null}
      </View>

      <View style={[styles.panel, { height: windowHeight * PANEL_RATIO }]}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.panelContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.panelHeader}>
            <AppText variant="cardTitle" style={styles.panelTitle}>
              {summary
                ? `머문 곳 ${stays.length}곳 · ${formatDistance(summary.distanceM)} · ${formatDuration(summary.durationSec)}`
                : `머문 곳 ${stays.length}곳 · 사진 ${detail.photos.length}장`}
            </AppText>
            {routes.length > 1 ? (
              <View style={styles.legend}>
                <Legend color={colors.primary} label="나" />
                <Legend color={colors.routePartner} label={partnerName} />
              </View>
            ) : null}
          </View>

          {group ? (
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <AppText variant="callout" color="inkSecondary" style={styles.panelTitle}>
                  {group.title}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="사진 모음 닫기"
                  hitSlop={10}
                  onPress={() => setGroup(null)}>
                  <AppText variant="callout" color="inkSecondary">
                    닫기
                  </AppText>
                </Pressable>
              </View>
              <PhotoStrip
                photos={group.photos}
                onPressPhoto={(i) => setViewer({ photos: group.photos, index: i })}
              />
            </View>
          ) : null}

          {empty ? (
            <AppText color="inkTertiary" align="center" style={styles.emptyText}>
              지도에 그릴 길이나 머문 곳이 아직 없어요.
            </AppText>
          ) : null}

          <View style={styles.list} onLayout={(e) => (listY.current = e.nativeEvent.layout.y)}>
            {stays.map((s, i) => {
              const active = highlighted.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${i + 1}번째 ${stayName(s)}, ${formatTime(s.startedAt)}부터 ${formatDuration(stayDurationSec(s))}`}
                  onLayout={(e) => (rowY.current[s.id] = e.nativeEvent.layout.y)}
                  onPress={() => onPressStay(s.id, s.lat, s.lng)}>
                  <Card
                    rounded="card"
                    background={active ? 'primarySoft' : 'surface'}
                    style={styles.stayRow}>
                    <View style={styles.order}>
                      <AppText variant="callout">{i + 1}</AppText>
                    </View>
                    <View style={styles.stayText}>
                      <AppText variant="cardTitle" numberOfLines={1}>
                        {stayName(s)}
                      </AppText>
                      <AppText variant="callout" color="inkTertiary">
                        {formatTime(s.startedAt)} ~ {formatTime(s.endedAt)} ·{' '}
                        {formatDuration(stayDurationSec(s))}
                      </AppText>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>

          {lost.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setHighlighted([]);
                setGroup({ title: '위치를 알 수 없는 사진', photos: lost });
              }}
              style={styles.lost}>
              <AppText variant="callout" color="inkSecondary" style={styles.lostText}>
                위치를 알 수 없는 사진 {lost.length}장 보기 ›
              </AppText>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>

      <PhotoViewer
        photos={viewer?.photos ?? []}
        index={viewer?.index ?? null}
        onClose={() => setViewer(null)}
      />
    </SafeAreaView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendLine, { backgroundColor: color }]} />
      <AppText variant="footnote" color="inkSecondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mapWrap: { flex: 1 },
  map: { flex: 1 },
  panel: {
    backgroundColor: colors.paper,
    borderTopWidth: 1.5,
    borderColor: colors.line,
  },
  panelContent: { padding: spacing.screen, gap: spacing.sm },
  panelHeader: { gap: spacing.xxs },
  panelTitle: { flexShrink: 1 },
  legend: { flexDirection: 'row', gap: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendLine: { width: 18, height: 4, borderRadius: 2 },
  section: { gap: spacing.xxs },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  list: { gap: spacing.xs },
  stayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  order: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.butter,
  },
  stayText: { flex: 1 },
  emptyText: { paddingVertical: spacing.sm },
  lost: { paddingVertical: spacing.xs },
  lostText: { textDecorationLine: 'underline' },
});
