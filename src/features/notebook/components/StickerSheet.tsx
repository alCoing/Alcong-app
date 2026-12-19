import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { borderWidth, colors, radius, spacing } from '@/theme';

import { STICKERS, type StickerDef } from '../stickers';

type Props = {
  open: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
};

const TILE = 72;

/** 스티커 고르는 시트: 알콩이 포즈 6종과 그림 스티커 10종 */
export function StickerSheet({ open, onClose, onPick }: Props) {
  const mascots = STICKERS.filter((s) => s.kind === 'mascot');
  const icons = STICKERS.filter((s) => s.kind === 'icon');

  return (
    <Sheet open={open} onClose={onClose} title="스티커 붙이기">
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.group}>
          <AppText variant="cardTitle">알콩이</AppText>
          <View style={styles.grid}>
            {mascots.map((s) => (
              <Tile key={s.id} sticker={s} onPress={() => onPick(s.id)} />
            ))}
          </View>
          <AppText variant="cardTitle">꾸미기</AppText>
          <View style={styles.grid}>
            {icons.map((s) => (
              <Tile key={s.id} sticker={s} onPress={() => onPick(s.id)} />
            ))}
          </View>
        </View>
      </ScrollView>
    </Sheet>
  );
}

function Tile({ sticker, onPress }: { sticker: StickerDef; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sticker.label} 스티커 붙이기`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      {sticker.kind === 'mascot' ? (
        <Mascot pose={sticker.pose} size={TILE - 12} still />
      ) : (
        <sticker.Icon width={TILE - 20} height={TILE - 20} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 380 },
  group: { gap: spacing.xs, paddingBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tile: {
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.button,
  },
  pressed: { opacity: 0.6 },
});
