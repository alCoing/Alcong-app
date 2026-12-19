import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { DecorLayer } from '@/features/notebook/components/DecorLayer';
import { DrawPad } from '@/features/notebook/components/DrawPad';
import { PageRenderer } from '@/features/notebook/components/PageRenderer';
import { StickerSheet } from '@/features/notebook/components/StickerSheet';
import { canAddPlacement, initialSpot } from '@/features/notebook/decor';
import {
  useNotebookPage,
  useSaveDecoration,
  type LocalDrawing,
} from '@/features/notebook/hooks/useNotebook';
import { uid } from '@/lib/id';
import {
  addPlacement,
  bringToFront,
  removePlacement,
  updatePlacement,
  type Transform,
} from '@/lib/placement';
import { borderWidth, colors, notebook, radius, spacing } from '@/theme';
import type { NotebookPage, PageAttachment, PagePlacement } from '@/types';

/** 수첩 페이지 꾸미기: 스티커 붙이기, 손그림 그리기, 끌어서 옮기고 두 손가락으로 크기·회전 */
export default function DecorateScreen() {
  const { pageId } = useLocalSearchParams<{ pageId: string }>();
  const page = useNotebookPage(pageId);

  return (
    <SafeAreaView style={styles.container}>
      {page.isError ? (
        <>
          <ScreenHeader title="꾸미기" back />
          <ErrorState
            title="페이지를 불러오지 못했어요"
            retrying={page.isRefetching}
            onRetry={() => void page.refetch()}
          />
        </>
      ) : page.data ? (
        <Decorator page={page.data} />
      ) : (
        <ScreenHeader title="꾸미기" back />
      )}
    </SafeAreaView>
  );
}

function Decorator({ page }: { page: NotebookPage }) {
  const partnerName = usePartnerName();
  const save = useSaveDecoration();

  const [placements, setPlacements] = useState<PagePlacement[]>(page.placements);
  const [locals, setLocals] = useState<Record<string, LocalDrawing>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea((cur) => (cur && cur.w === width && cur.h === height ? cur : { w: width, h: height }));
  }, []);

  const pageWidth = area ? Math.max(0, Math.min(area.w, area.h / notebook.pageAspect)) : 0;
  const pageHeight = pageWidth * notebook.pageAspect;

  // 저장 전 손그림도 읽기 화면과 같은 렌더러로 그리도록 첨부처럼 만든다
  const attachments = useMemo<PageAttachment[]>(
    () => [
      ...page.attachments,
      ...Object.entries(locals).map(([id, d]): PageAttachment => ({
        id,
        kind: 'drawing',
        uri: d.uri,
        aspect: d.aspect,
        author: 'me',
        createdAt: 0,
      })),
    ],
    [page.attachments, locals],
  );

  const edit = (next: PagePlacement[]) => {
    setPlacements(next);
    setDirty(true);
  };

  const addItem = (kind: PagePlacement['kind'], refId: string) => {
    if (!canAddPlacement(placements.length)) {
      Alert.alert('더 붙일 수 없어요', '한 페이지에는 30개까지 붙일 수 있어요.');
      return false;
    }
    const id = uid();
    edit(
      addPlacement(placements, {
        id,
        kind,
        refId,
        scale: 1,
        ...initialSpot(placements.length),
      }),
    );
    setSelectedId(id);
    return true;
  };

  const pickSticker = (stickerId: string) => {
    setStickerOpen(false);
    addItem('sticker', stickerId);
  };

  const finishDrawing = (d: LocalDrawing) => {
    const tempId = `local-${uid()}`;
    setLocals((cur) => ({ ...cur, [tempId]: d }));
    setDrawing(false);
    addItem('drawing', tempId);
  };

  const commit = (id: string, t: Transform) => {
    const cur = placements.find((p) => p.id === id);
    if (!cur) return;
    // 눌렀다 뗀 것뿐이면 바뀐 게 없으니 저장할 것으로 치지 않는다
    if (cur.x === t.x && cur.y === t.y && cur.rotation === t.rotation && cur.scale === t.scale) {
      return;
    }
    edit(updatePlacement(placements, id, t));
  };

  const submit = () =>
    save.mutate(
      { page, placements, locals },
      {
        onSuccess: () => router.back(),
        onError: () => Alert.alert('저장하지 못했어요', '잠시 뒤에 다시 해 주세요.'),
      },
    );

  const leave = () => {
    if (!dirty) {
      router.back();
      return;
    }
    Alert.alert('저장하지 않고 나갈까요?', '꾸민 내용이 사라져요.', [
      { text: '계속 꾸미기', style: 'cancel' },
      { text: '나가기', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  if (drawing) {
    return (
      <>
        <ScreenHeader title="그림 그리기" />
        <ScrollView contentContainerStyle={styles.drawBody} keyboardShouldPersistTaps="handled">
          <DrawPad onCancel={() => setDrawing(false)} onDone={finishDrawing} />
        </ScrollView>
      </>
    );
  }

  return (
    <>
      <ScreenHeader title="꾸미기" back={leave} />

      <View style={styles.pageArea} onLayout={onLayout}>
        {pageWidth > 0 ? (
          <PageRenderer
            page={{ ...page, attachments, placements }}
            width={pageWidth}
            partnerName={partnerName}
            overlay={
              <DecorLayer
                placements={placements}
                attachments={attachments}
                width={pageWidth}
                height={pageHeight}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onCommit={commit}
              />
            }
          />
        ) : null}
      </View>

      <View style={styles.tools}>
        {selectedId ? (
          <>
            <ToolButton label="앞으로" onPress={() => edit(bringToFront(placements, selectedId))} />
            <ToolButton
              label="삭제"
              onPress={() => {
                edit(removePlacement(placements, selectedId));
                setSelectedId(null);
              }}
            />
            <ToolButton label="선택 해제" onPress={() => setSelectedId(null)} />
          </>
        ) : (
          <AppText variant="callout" color="inkSecondary" align="center">
            {placements.length > 0
              ? '꾸밈을 눌러 고르면 옮기고 크기·회전을 바꿀 수 있어요.'
              : '스티커를 붙이거나 그림을 그려 보세요.'}
          </AppText>
        )}
      </View>

      <View style={styles.bottom}>
        <View style={styles.flex}>
          <Button
            label="스티커"
            variant="soft"
            size="medium"
            onPress={() => setStickerOpen(true)}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="그림 그리기"
            variant="outline"
            size="medium"
            onPress={() => setDrawing(true)}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="저장"
            size="medium"
            loading={save.isPending}
            disabled={!dirty}
            onPress={submit}
          />
        </View>
      </View>

      <StickerSheet open={stickerOpen} onClose={() => setStickerOpen(false)} onPick={pickSticker} />
    </>
  );
}

function ToolButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.tool, pressed && styles.pressed]}>
      <AppText variant="callout">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  pageArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  drawBody: { paddingBottom: spacing.xl },
  tools: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.screen,
  },
  tool: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.6 },
  bottom: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.md,
  },
  flex: { flex: 1 },
});
