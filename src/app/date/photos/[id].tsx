import { useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextLink } from '@/components/ui/TextLink';
import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { useDateDetail } from '@/features/date/hooks/useDates';
import { canScanLibrary, type PhotoAccess } from '@/features/date/photos/access';
import { clientIdOf } from '@/features/date/photos/clientId';
import { PhotoGridCell } from '@/features/date/photos/components/PhotoGridCell';
import { getEffectivePhotoAccess, getPhotoSource } from '@/features/date/photos/devSource';
import { presentMorePhotos } from '@/features/date/photos/permissions';
import { pickPhotosByHand } from '@/features/date/photos/pickPhotos';
import { prepareDatePhoto } from '@/features/date/photos/prepare';
import {
  allSelected,
  deselectAll,
  NONE_DESELECTED,
  selectedOf,
  toggle,
} from '@/features/date/photos/selection';
import type { PhotoMeta } from '@/features/date/photos/types';
import { uploadInBatches } from '@/features/date/photos/uploadBatches';
import { usePhotoLibrary } from '@/features/date/photos/usePhotoLibrary';
import { filterByRange } from '@/features/date/photos/window';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { resolveGuide } from '@/features/mascot/messages';
import { now } from '@/lib/clock';
import { photoWindow } from '@/lib/dateWindow';
import { formatDate, dateKey } from '@/lib/date';
import { formatTime } from '@/lib/time';
import { borderWidth, colors, radius, spacing } from '@/theme';

const COLUMNS = 3;
const GAP = 6;
/** 한 번에 등록하는 사진 수. 서버 요청 한 번에 너무 많이 싣지 않으려고 */
const UPLOAD_BATCH = 5;

type Phase = 'select' | 'uploading' | 'failed' | 'done';

/**
 * 데이트 중 찍은 사진 올리기. 사진 앱에서 데이트 시간대 사진을 찾아 격자로 보여 주고(기본 전체 선택),
 * 고른 사진만 올린다. iOS "선택한 사진만"이면 사진을 더 고르거나 직접 고르게 안내한다.
 */
export default function DatePhotosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const { width } = useWindowDimensions();
  const { data: detail, isError, refetch, isRefetching } = useDateDetail(id);

  const [access, setAccess] = useState<PhotoAccess | null>(null);
  const [extras, setExtras] = useState<PhotoMeta[]>([]);
  const [deselected, setDeselected] = useState(NONE_DESELECTED);
  const [phase, setPhase] = useState<Phase>('select');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [failed, setFailed] = useState<PhotoMeta[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // 권한 확인. 아직 한 번도 안 물어봤으면 안내 화면으로 (허용되면 이 화면으로 돌아온다).
  // 권한 안내나 설정에 다녀온 뒤에도 다시 읽는다
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void getEffectivePhotoAccess().then((a) => {
        if (!alive) return;
        setAccess(a);
        if (a === 'undetermined') {
          router.replace({ pathname: '/permissions/photos', params: { dateId: id } });
        }
      });
      return () => {
        alive = false;
      };
    }, [id]),
  );

  const startedAt = detail?.session.startedAt;
  const endedAt = detail?.session.endedAt ?? null;
  const range = useMemo(
    () => (startedAt === undefined ? null : photoWindow(startedAt, endedAt, now())),
    [startedAt, endedAt],
  );
  const scannable = access !== null && canScanLibrary(access);
  const library = usePhotoLibrary(range, scannable);

  const uploadedIds = useMemo(
    () => new Set((detail?.photos ?? []).filter((p) => p.author === 'me').map((p) => p.clientId)),
    [detail?.photos],
  );

  const candidates = useMemo(() => {
    const seen = new Set<string>();
    const all: PhotoMeta[] = [];
    for (const m of [...library.items, ...extras]) {
      const cid = clientIdOf(m);
      if (seen.has(cid) || uploadedIds.has(cid)) continue;
      seen.add(cid);
      all.push(m);
    }
    return all.sort((a, b) => a.takenAt - b.takenAt);
  }, [library.items, extras, uploadedIds]);

  const chosen = selectedOf(candidates, clientIdOf, deselected);
  const everyId = candidates.map(clientIdOf);
  const cell = (width - spacing.screen * 2 - GAP * (COLUMNS - 1)) / COLUMNS;

  const runUpload = async (list: PhotoMeta[]) => {
    if (!detail) return;
    setPhase('uploading');
    setProgress({ done: 0, total: list.length });
    const source = getPhotoSource();
    // 위치 추정에는 내 경로만 쓴다 (사진은 내 폰으로 찍었다)
    const track = detail.tracks.filter((p) => p.author === 'me');
    const result = await uploadInBatches(list, {
      batchSize: UPLOAD_BATCH,
      send: async (batch) => {
        const inputs = await Promise.all(batch.map((m) => prepareDatePhoto(m, { source, track })));
        await repositories.date.addPhotos(detail.session.id, inputs);
      },
      onProgress: (done, total) => setProgress({ done, total }),
    });
    await qc.invalidateQueries({ queryKey: queryKeys.dates });
    setFailed(result.failed);
    setPhase(result.failed.length ? 'failed' : 'done');
  };

  const pickByHand = async () => {
    try {
      const { picked, noTime } = await pickPhotosByHand();
      const inside = range ? filterByRange(picked, range) : picked;
      const outside = picked.length - inside.length;
      setExtras((prev) => [...prev, ...inside]);
      const skipped = [
        noTime ? `촬영 시간을 알 수 없는 사진 ${noTime}장` : null,
        outside ? `데이트 시간이 아닌 때 찍은 사진 ${outside}장` : null,
      ].filter(Boolean);
      setNotice(skipped.length ? `${skipped.join(', ')}은 뺐어요.` : null);
    } catch {
      Alert.alert('사진을 열 수 없어요', '잠시 뒤에 다시 해 주세요.');
    }
  };

  const pickMore = async () => {
    await presentMorePhotos();
    void library.reload();
  };

  if (isError) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="사진 올리기" back />
        <ErrorState
          title="데이트 정보를 불러오지 못했어요"
          retrying={isRefetching}
          onRetry={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  if (phase === 'uploading') {
    const pct = progress.total ? progress.done / progress.total : 0;
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="사진 올리기" />
        <View style={styles.center}>
          <MascotGuide pose="cheer" text="사진을 올리고 있어요. 잠시만 기다려 줘요!" />
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: progress.total, now: progress.done }}>
            <View style={[styles.fill, { width: `${pct * 100}%` }]} />
          </View>
          <AppText color="inkSecondary">
            {progress.done} / {progress.total}장
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'done' || phase === 'failed') {
    const done = resolveGuide('photos.done');
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="사진 올리기" />
        <View style={styles.center}>
          {phase === 'done' ? (
            <MascotGuide pose={done.pose} text={done.text} />
          ) : (
            <MascotGuide
              pose="worry"
              text={`${failed.length}장을 올리지 못했어요. 인터넷을 확인하고 다시 해 봐요.`}
            />
          )}
        </View>
        <View style={styles.bottom}>
          {phase === 'failed' ? (
            <Button label={`다시 시도 (${failed.length}장)`} onPress={() => runUpload(failed)} />
          ) : null}
          <Button
            label="완료"
            variant={phase === 'failed' ? 'outline' : 'primary'}
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  // 사진 앱을 못 읽는 상태 (거부·다시 묻지 않기)
  if (access !== null && !scannable && access !== 'undetermined') {
    const g = resolveGuide('permission.photosDenied');
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="사진 올리기" back />
        <View style={styles.center}>
          <MascotGuide pose={g.pose} text={g.text} />
        </View>
        <View style={styles.bottom}>
          <Button
            label="사진 접근 허용하기"
            onPress={() => router.push({ pathname: '/permissions/photos', params: { dateId: id } })}
          />
          <TextLink label="사진 직접 고르기" onPress={pickByHand} style={styles.link} />
        </View>
      </SafeAreaView>
    );
  }

  const guide = resolveGuide(candidates.length ? 'photos.upload' : 'empty.photos', {
    count: candidates.length,
  });
  const waiting = library.loading || access === null || !detail;
  const header = (
    <View style={styles.listHeader}>
      <MascotGuide pose={guide.pose} text={guide.text} />
      {access === 'limited' ? (
        <Card rounded="cardLarge" style={styles.banner}>
          <AppText variant="callout" color="inkSecondary">
            {'"선택한 사진만"'} 허용 중이라 고른 사진 안에서만 찾았어요. 빠진 사진이 있으면 더
            고르거나 직접 골라 주세요.
          </AppText>
          <TextLink label="사진 더 고르기" onPress={pickMore} variant="callout" />
        </Card>
      ) : null}
      {notice ? (
        <AppText variant="caption" color="inkTertiary">
          {notice}
        </AppText>
      ) : null}
      {candidates.length ? (
        <View style={styles.countRow}>
          <AppText variant="callout" color="inkSecondary">
            {chosen.length}장 선택 · 찾은 사진 {candidates.length}장
            {library.loadingMore ? ' (더 찾는 중…)' : ''}
          </AppText>
          <TextLink
            label={allSelected(everyId, deselected) ? '모두 해제' : '모두 선택'}
            variant="callout"
            onPress={() =>
              setDeselected(
                allSelected(everyId, deselected) ? deselectAll(everyId) : NONE_DESELECTED,
              )
            }
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="사진 올리기" back />
      {library.error ? (
        <ErrorState
          title="사진을 불러오지 못했어요"
          retrying={library.loading}
          onRetry={() => library.reload()}
        />
      ) : (
        <FlatList
          data={candidates}
          keyExtractor={clientIdOf}
          numColumns={COLUMNS}
          columnWrapperStyle={{ gap: GAP }}
          contentContainerStyle={styles.grid}
          ListHeaderComponent={header}
          ListEmptyComponent={
            waiting ? undefined : (
              <AppText color="inkTertiary" align="center">
                {detail
                  ? `${formatDate(dateKey(detail.session.startedAt))} 데이트 시간에 찍은 사진이 없어요.`
                  : ''}
              </AppText>
            )
          }
          initialNumToRender={18}
          windowSize={7}
          renderItem={({ item }) => {
            const cid = clientIdOf(item);
            return (
              <PhotoGridCell
                uri={item.uri}
                size={cell}
                selected={!deselected.has(cid)}
                onToggle={() => setDeselected((d) => toggle(d, cid))}
                label={`${formatTime(item.takenAt)}에 찍은 사진`}
              />
            );
          }}
          ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
        />
      )}
      <View style={styles.bottom}>
        <Button
          label={chosen.length ? `${chosen.length}장 올리기` : '올릴 사진이 없어요'}
          disabled={!chosen.length || library.loadingMore || waiting}
          onPress={() => runUpload(chosen)}
        />
        <TextLink label="사진 직접 고르기" onPress={pickByHand} style={styles.link} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  center: {
    flex: 1,
    padding: spacing.screen,
    gap: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listHeader: { gap: spacing.sm, paddingBottom: spacing.sm },
  banner: { padding: spacing.md, gap: spacing.xs },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grid: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md, gap: spacing.xs },
  link: { alignSelf: 'center', paddingVertical: spacing.xs },
  track: {
    alignSelf: 'stretch',
    height: 12,
    borderRadius: radius.full,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.primary },
});
