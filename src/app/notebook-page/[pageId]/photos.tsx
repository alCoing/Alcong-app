import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useDateDetail } from '@/features/date/hooks/useDates';
import { useNotebookPage, useSavePagePhotos } from '@/features/notebook/hooks/useNotebook';
import { MAX_PAGE_PHOTOS, moveItem, resolvePagePhotos, toggleSelection } from '@/lib/notebook';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { DatePhoto, NotebookPage } from '@/types';

/** 수첩 페이지에 쓸 사진 고르기: 그 데이트 사진 중에서 고르고, 순서를 바꾼다 */
export default function NotebookPhotosScreen() {
  const { pageId } = useLocalSearchParams<{ pageId: string }>();
  const page = useNotebookPage(pageId);
  const detail = useDateDetail(page.data?.dateSessionId);

  if (page.isError || detail.isError) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="사진 고르기" back />
        <ErrorState
          title="사진을 불러오지 못했어요"
          retrying={page.isRefetching || detail.isRefetching}
          onRetry={() => {
            void page.refetch();
            void detail.refetch();
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="사진 고르기" back />
      {page.data && detail.data ? (
        <PhotoPicker page={page.data} photos={detail.data.photos} />
      ) : null}
    </SafeAreaView>
  );
}

function PhotoPicker({ page, photos }: { page: NotebookPage; photos: DatePhoto[] }) {
  const { width } = useWindowDimensions();
  const save = useSavePagePhotos();
  // 처음에는 지금 페이지에 있는 사진 (데이트에서 사라진 사진은 뺀다)
  const [ids, setIds] = useState(() =>
    resolvePagePhotos(
      photos,
      page.photos.map((p) => p.id),
    ).map((p) => p.id),
  );

  const gap = spacing.xs;
  const tile = Math.floor((width - spacing.screen * 2 - gap * 2) / 3);
  const byId = new Map(photos.map((p) => [p.id, p]));
  const full = ids.length >= MAX_PAGE_PHOTOS;

  const submit = () =>
    save.mutate(
      { pageId: page.id, photoIds: ids },
      {
        onSuccess: () => router.back(),
        onError: () => Alert.alert('저장하지 못했어요', '잠시 뒤에 다시 해 주세요.'),
      },
    );

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.titleRow}>
          <AppText variant="cardTitle">{page.title}</AppText>
          <Chip tone={full ? 'pinkTexture' : 'plain'} height={26} textVariant="footnote">
            {`${ids.length}/${MAX_PAGE_PHOTOS}장`}
          </Chip>
        </View>
        <AppText variant="callout" color="inkSecondary">
          수첩에 붙일 사진을 눌러 고르세요. 최대 {MAX_PAGE_PHOTOS}장까지 붙일 수 있어요.
        </AppText>

        {photos.length === 0 ? (
          <AppText color="inkTertiary" align="center" style={styles.empty}>
            이 데이트에는 올린 사진이 없어요.
          </AppText>
        ) : (
          <View style={[styles.grid, { gap }]}>
            {photos.map((p) => {
              const order = ids.indexOf(p.id);
              const selected = order >= 0;
              const blocked = !selected && full;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected, disabled: blocked }}
                  accessibilityLabel={selected ? `사진, ${order + 1}번째로 선택됨` : '사진'}
                  onPress={() => setIds((cur) => toggleSelection(cur, p.id))}
                  style={[
                    styles.tile,
                    { width: tile, height: tile },
                    selected && styles.tileOn,
                    blocked && styles.tileOff,
                  ]}>
                  <Image source={p.uri} contentFit="cover" style={StyleSheet.absoluteFill} />
                  {selected ? (
                    <View style={styles.badge}>
                      <AppText variant="footnote" color="white">
                        {order + 1}
                      </AppText>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}

        {ids.length > 1 ? (
          <View style={styles.orderBlock}>
            <AppText variant="cardTitle">붙이는 순서</AppText>
            {ids.map((id, i) => (
              <Card key={id} style={styles.orderRow}>
                <AppText variant="cardTitle" color="primary" style={styles.orderNo}>
                  {i + 1}
                </AppText>
                <Image source={byId.get(id)?.uri} contentFit="cover" style={styles.thumb} />
                <View style={styles.orderBtns}>
                  <Chip
                    height={30}
                    textVariant="callout"
                    onPress={i > 0 ? () => setIds((cur) => moveItem(cur, i, i - 1)) : undefined}>
                    위로
                  </Chip>
                  <Chip
                    height={30}
                    textVariant="callout"
                    onPress={
                      i < ids.length - 1
                        ? () => setIds((cur) => moveItem(cur, i, i + 1))
                        : undefined
                    }>
                    아래로
                  </Chip>
                </View>
              </Card>
            ))}
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.bottom}>
        <Button label="저장" loading={save.isPending} onPress={submit} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.screen, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  empty: { paddingVertical: spacing.xl },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    overflow: 'hidden',
    borderRadius: radius.polaroid,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.photo,
  },
  tileOn: { borderColor: colors.primary, borderWidth: borderWidth.focus },
  tileOff: { opacity: 0.4 },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  orderBlock: { gap: spacing.xs, marginTop: spacing.sm },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xs,
  },
  orderNo: { width: 24, textAlign: 'center' },
  thumb: { width: 48, height: 48, borderRadius: radius.polaroid, backgroundColor: colors.photo },
  orderBtns: { flexDirection: 'row', gap: spacing.xs, marginLeft: 'auto' },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md },
});
