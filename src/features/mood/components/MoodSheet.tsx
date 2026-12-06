import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { borderWidth, colors, spacing } from '@/theme';
import type { MoodId } from '@/types';

import { MOODS } from '../moods';

type Props = {
  open: boolean;
  onClose: () => void;
  selected: MoodId | null;
  partnerName: string;
  onSelect: (mood: MoodId) => void;
};

/** 오늘 기분 고르기 (Figma 137:285: 3×2, 칸 110×120 r16, 고른 칸만 테두리) */
export function MoodSheet({ open, onClose, selected, partnerName, onSelect }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="오늘 기분은 어때요?">
      <View style={styles.grid}>
        {MOODS.map((m) => {
          const on = m.id === selected;
          return (
            <Pressable
              key={m.id}
              accessibilityRole="radio"
              accessibilityLabel={m.label}
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(m.id)}
              style={({ pressed }) => [
                styles.cell,
                on && styles.cellOn,
                pressed && styles.pressed,
              ]}>
              <Image source={m.image} style={styles.face} contentFit="contain" />
              <AppText variant="input">{m.label}</AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText variant="callout" color="inkSecondary" align="center" style={styles.note}>
        {`${partnerName}에게도 바로 보여요`}
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
    marginTop: spacing.xs,
  },
  cell: {
    width: '31%',
    height: 120,
    borderRadius: 16,
    borderWidth: borderWidth.hairline,
    borderColor: colors.surface,
    alignItems: 'center',
    paddingTop: 4,
  },
  cellOn: {
    borderColor: colors.line,
  },
  pressed: {
    opacity: 0.7,
  },
  face: {
    width: 80,
    height: 80,
  },
  note: {
    marginTop: spacing.lg,
  },
});
