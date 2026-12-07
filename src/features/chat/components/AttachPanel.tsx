import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Doodle, type DoodleName } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { formatDrawingDateTime } from '@/features/drawing/format';
import { useDrawings } from '@/features/drawing/hooks/useDrawings';
import { borderWidth, colors, spacing } from '@/theme';
import type { Drawing } from '@/types';

import { STICKERS } from '../stickers';

export type AttachMode = 'menu' | 'sticker' | 'drawing';

type Props = {
  mode: AttachMode;
  onChangeMode: (mode: AttachMode) => void;
  onPickPhoto: () => void;
  onSendSticker: (id: string) => void;
  onSendDrawing: (drawing: Drawing) => void;
};

/** 첨부 패널 (Figma 141:185 사진·그림·스티커, 141:300 스티커, 141:471 그림 고르기) */
export function AttachPanel({
  mode,
  onChangeMode,
  onPickPhoto,
  onSendSticker,
  onSendDrawing,
}: Props) {
  return (
    <View style={styles.panel}>
      {mode === 'menu' ? (
        <View style={styles.menu}>
          <MenuItem doodle="attachPhoto" label="사진" onPress={onPickPhoto} />
          <MenuItem doodle="attachDrawing" label="그림" onPress={() => onChangeMode('drawing')} />
          <MenuItem doodle="attachSticker" label="스티커" onPress={() => onChangeMode('sticker')} />
        </View>
      ) : mode === 'sticker' ? (
        <StickerPicker onBack={() => onChangeMode('menu')} onSend={onSendSticker} />
      ) : (
        <DrawingPicker onBack={() => onChangeMode('menu')} onSend={onSendDrawing} />
      )}
    </View>
  );
}

function MenuItem({
  doodle,
  label,
  onPress,
}: {
  doodle: DoodleName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} 보내기`}
      onPress={onPress}
      style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}>
      <Doodle name={doodle} />
      <AppText>{label}</AppText>
    </Pressable>
  );
}

function PanelHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`뒤로, ${title}`}
        onPress={onBack}
        hitSlop={8}>
        <AppText variant="input">‹ {title}</AppText>
      </Pressable>
      {right}
    </View>
  );
}

function StickerPicker({ onBack, onSend }: { onBack: () => void; onSend: (id: string) => void }) {
  return (
    <>
      <PanelHeader title="알콩 스티커" onBack={onBack} />
      <View style={styles.grid}>
        {STICKERS.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={`${s.label} 스티커 보내기`}
            onPress={() => onSend(s.id)}
            style={({ pressed }) => [styles.sticker, pressed && styles.pressed]}>
            <s.Svg width={70} height={61} />
            <AppText variant="footnote" numberOfLines={1}>
              {s.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function DrawingPicker({ onBack, onSend }: { onBack: () => void; onSend: (d: Drawing) => void }) {
  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useDrawings();
  const drawings = data?.pages.flatMap((p) => p.items) ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = drawings.find((d) => d.id === selectedId) ?? null;

  return (
    <>
      <PanelHeader
        title="보낼 그림 고르기"
        onBack={onBack}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="고른 그림 보내기"
            accessibilityState={{ disabled: !selected }}
            disabled={!selected}
            onPress={() => selected && onSend(selected)}
            style={[styles.sendPill, !selected && styles.disabled]}>
            <PencilTexture />
            <AppText variant="callout" color="white">
              보내기
            </AppText>
          </Pressable>
        }
      />
      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : drawings.length === 0 ? (
        <AppText color="inkSecondary" align="center" style={styles.loading}>
          아직 주고받은 그림이 없어요
        </AppText>
      ) : (
        <ScrollView
          style={styles.drawingScroll}
          contentContainerStyle={styles.drawingGrid}
          onScroll={({ nativeEvent: e }) => {
            const nearEnd =
              e.contentOffset.y + e.layoutMeasurement.height > e.contentSize.height - 60;
            if (nearEnd && hasNextPage && !isFetchingNextPage) void fetchNextPage();
          }}
          scrollEventThrottle={200}>
          {drawings.map((d) => {
            const on = d.id === selectedId;
            return (
              <Pressable
                key={d.id}
                accessibilityRole="button"
                accessibilityLabel={`${d.author === 'me' ? '내가 그린' : '받은'} 그림, ${formatDrawingDateTime(d.createdAt)}`}
                accessibilityState={{ selected: on }}
                onPress={() => setSelectedId(on ? null : d.id)}
                style={[styles.drawing, on && styles.drawingOn]}>
                <Image source={d.image} style={styles.drawingImage} contentFit="contain" />
                {on ? (
                  <View style={styles.check}>
                    <PencilTexture />
                    <AppText variant="input" color="white">
                      ✓
                    </AppText>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  menu: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical: 4,
  },
  menuItem: {
    width: 96,
    height: 96,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    alignItems: 'center',
    paddingTop: 5,
  },
  pressed: {
    opacity: 0.7,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: spacing.xs,
    minHeight: 28,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'center',
  },
  sticker: {
    width: 80,
    height: 96,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    alignItems: 'center',
    paddingTop: 4,
    gap: 2,
  },
  sendPill: {
    width: 66,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  disabled: {
    opacity: 0.5,
  },
  loading: {
    marginVertical: spacing.lg,
  },
  drawingScroll: {
    maxHeight: 212,
  },
  drawingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  drawing: {
    width: 106,
    height: 100,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  drawingOn: {
    borderWidth: 3,
    borderColor: colors.primary,
  },
  drawingImage: {
    width: 88,
    height: 88,
  },
  check: {
    position: 'absolute',
    top: 3,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
