import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTabBarInset } from '@/components/ui/TabBar';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { formatMonth, shiftMonth, toYearMonth } from '@/features/date/records';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { useMascotGuide } from '@/features/mascot/useMascotGuide';
import { NotebookCover } from '@/features/notebook/components/NotebookCover';
import { NoteSheet } from '@/features/notebook/components/NoteSheet';
import { PageFlipper } from '@/features/notebook/components/PageFlipper';
import { PageRenderer } from '@/features/notebook/components/PageRenderer';
import {
  useNotebookMonth,
  useNotebookMonths,
  useNotebookPage,
  useSaveNote,
} from '@/features/notebook/hooks/useNotebook';
import { now } from '@/lib/clock';
import { colors, notebook, spacing } from '@/theme';

/** 수첩 탭: 월 표지와 페이지를 가로로 넘겨 보고, 한마디·사진 배치를 고친다 */
export default function NotebookScreen() {
  const tabInset = useTabBarInset();
  const partnerName = usePartnerName();
  const { page: pageParam, t } = useLocalSearchParams<{ page?: string; t?: string }>();

  const [month, setMonth] = useState(() => toYearMonth(now()));
  const [index, setIndex] = useState(0);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);

  // 다른 화면에서 특정 페이지를 열어 달라고 왔을 때 (데이트 요약의 "수첩에 남기기")
  const linkKey = pageParam ? `${pageParam}:${t ?? ''}` : null;
  const [handledLink, setHandledLink] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const linked = useNotebookPage(pageParam);
  if (linkKey && linked.data && handledLink !== linkKey) {
    setHandledLink(linkKey);
    setFocusId(linked.data.id);
    setMonth(linked.data.month);
    setIndex(0);
  }

  const months = useNotebookMonths();
  const { data, isPending, isError, refetch, isRefetching } = useNotebookMonth(month);

  if (focusId && data && data.month === month) {
    const found = data.pages.findIndex((p) => p.id === focusId);
    setFocusId(null);
    if (found >= 0) setIndex(found + 1);
  }

  const goMonth = (next: string) => {
    setMonth(next);
    setIndex(0);
  };
  const hasEarlier = (months.data ?? []).some((m) => m < month);
  const hasLater = (months.data ?? []).some((m) => m > month) || month < toYearMonth(now());

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea((cur) => (cur && cur.w === width && cur.h === height ? cur : { w: width, h: height }));
  }, []);

  const count = data ? data.pages.length + 1 : 1;
  const current = data && index > 0 ? (data.pages[index - 1] ?? null) : null;

  // 페이지가 영역(가로, 세로)을 넘지 않게. 아래 쪽 안내 줄 높이를 뺀다
  const pageWidth = area
    ? Math.max(0, Math.min(area.w, (area.h - PAGER_FOOTER) / notebook.pageAspect))
    : 0;
  const pageHeight = pageWidth * notebook.pageAspect;

  const saveNote = useSaveNote();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="수첩" />

      <View style={styles.monthBar}>
        <ArrowButton
          label="이전 달"
          glyph="‹"
          disabled={!hasEarlier}
          onPress={() => goMonth(shiftMonth(month, -1))}
        />
        <AppText variant="subtitle" accessibilityRole="header">
          {formatMonth(month)}
        </AppText>
        <ArrowButton
          label="다음 달"
          glyph="›"
          disabled={!hasLater}
          onPress={() => goMonth(shiftMonth(month, 1))}
        />
      </View>

      <View style={[styles.body, { paddingBottom: tabInset }]}>
        <View style={styles.pagerArea} onLayout={onLayout}>
          {isError ? (
            <ErrorState
              title="수첩을 불러오지 못했어요"
              retrying={isRefetching}
              onRetry={() => void refetch()}
            />
          ) : isPending || !area || !data ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <View style={{ width: pageWidth, alignItems: 'center', gap: spacing.xs }}>
              <PageFlipper
                key={month}
                count={count}
                index={index}
                onIndexChange={setIndex}
                width={pageWidth}
                height={pageHeight}
                renderPage={(i) =>
                  i === 0 ? (
                    <NotebookCover notebook={data} width={pageWidth} />
                  ) : (
                    <PageRenderer
                      page={data.pages[i - 1]}
                      width={pageWidth}
                      partnerName={partnerName}
                      onPressMyNote={() => {
                        setNoteOpen(true);
                      }}
                    />
                  )
                }
              />
              <View style={styles.pageNav}>
                <ArrowButton
                  label="이전 쪽"
                  glyph="‹"
                  disabled={index === 0}
                  onPress={() => setIndex(index - 1)}
                />
                <AppText variant="callout" color="inkSecondary" style={styles.pageLabel}>
                  {index === 0 ? '표지' : `${index} / ${count - 1}쪽`}
                </AppText>
                <ArrowButton
                  label="다음 쪽"
                  glyph="›"
                  disabled={index >= count - 1}
                  onPress={() => setIndex(index + 1)}
                />
              </View>
            </View>
          )}
        </View>

        {data && data.pages.length === 0 ? (
          <View style={styles.footer}>
            <EmptyGuide />
          </View>
        ) : current ? (
          <View style={styles.actions}>
            <Button
              label={current.notes.me ? '한마디 고치기' : '한마디 쓰기'}
              variant="soft"
              size="pill"
              onPress={() => setNoteOpen(true)}
            />
            <Button
              label="꾸미기"
              variant="outline"
              size="pill"
              onPress={() =>
                router.push({
                  pathname: '/notebook-page/[pageId]/decorate',
                  params: { pageId: current.id },
                })
              }
            />
            <Button
              label="사진 고르기"
              variant="outline"
              size="pill"
              onPress={() =>
                router.push({
                  pathname: '/notebook-page/[pageId]/photos',
                  params: { pageId: current.id },
                })
              }
            />
          </View>
        ) : null}
      </View>

      {current ? (
        <NoteSheet
          open={noteOpen}
          onClose={() => setNoteOpen(false)}
          initial={current.notes.me}
          saving={saveNote.isPending}
          onSave={(text) => {
            setNoteOpen(false);
            saveNote.mutate({ page: current, text });
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** 페이지 아래 쪽 이동 줄 높이 */
const PAGER_FOOTER = 44;

function EmptyGuide() {
  const guide = useMascotGuide('empty.notebook');
  return guide.visible ? <MascotGuide {...guide.props} /> : null;
}

function ArrowButton({
  label,
  glyph,
  disabled,
  onPress,
}: {
  label: string;
  glyph: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => [
        styles.arrow,
        disabled && styles.arrowOff,
        pressed && styles.pressed,
      ]}>
      <AppText variant="title">{glyph}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.screen,
  },
  body: { flex: 1, paddingHorizontal: spacing.screen, gap: spacing.xs },
  pagerArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageNav: {
    height: PAGER_FOOTER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  pageLabel: { flex: 1, textAlign: 'center' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowOff: { opacity: 0.25 },
  pressed: { opacity: 0.6 },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
  footer: { paddingBottom: spacing.xs },
});
