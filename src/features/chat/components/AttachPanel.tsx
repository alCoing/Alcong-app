import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Doodle, type DoodleName } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, spacing } from '@/theme';

import { STICKERS } from '../stickers';

export type AttachMode = 'menu' | 'sticker';

type Props = {
  mode: AttachMode;
  onChangeMode: (mode: AttachMode) => void;
  onPickPhoto: () => void;
  onSendSticker: (id: string) => void;
};

/** 첨부 패널 (Figma 141:185 사진·스티커, 141:300 스티커) */
export function AttachPanel({ mode, onChangeMode, onPickPhoto, onSendSticker }: Props) {
  return (
    <View style={styles.panel}>
      {mode === 'menu' ? (
        <View style={styles.menu}>
          <MenuItem doodle="attachPhoto" label="사진" onPress={onPickPhoto} />
          <MenuItem doodle="attachSticker" label="스티커" onPress={() => onChangeMode('sticker')} />
        </View>
      ) : (
        <StickerPicker onBack={() => onChangeMode('menu')} onSend={onSendSticker} />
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
});
