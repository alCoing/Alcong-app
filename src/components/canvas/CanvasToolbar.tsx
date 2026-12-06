import * as Haptics from 'expo-haptics';
import type { FC, ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { SvgProps } from 'react-native-svg';

import EraserIcon from '@/assets/icons/eraser.svg';
import TrashIcon from '@/assets/icons/trash.svg';
import UndoIcon from '@/assets/icons/undo.svg';
import { borderWidth, colors, spacing } from '@/theme';

import { PEN_COLORS, PEN_WIDTHS, type Pen } from './constants';

type Props = {
  pen: Pen;
  onChange: (pen: Pen) => void;
  onUndo: () => void;
  onClear: () => void;
  canUndo: boolean;
  canClear: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * 색·굵기·지우개·실행 취소·전체 지우기 (Figma Palette 138:493: 362×76, r12).
 * 선택한 굵기와 켜진 지우개는 노란 알약으로 표시합니다.
 */
export function CanvasToolbar({ pen, onChange, onUndo, onClear, canUndo, canClear, style }: Props) {
  const pick = (next: Partial<Pen>) => {
    Haptics.selectionAsync();
    onChange({ ...pen, ...next });
  };

  return (
    <View style={[styles.box, style]}>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="펜 색">
        {PEN_COLORS.map((color) => {
          const selected = !pen.erase && pen.color === color;
          return (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={COLOR_NAMES[color]}
              accessibilityState={{ selected }}
              hitSlop={4}
              onPress={() => pick({ color, erase: false })}
              style={[styles.swatchRing, selected && styles.swatchRingOn]}>
              <View style={[styles.swatch, { backgroundColor: color }]} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.row}>
        <View style={styles.widths} accessibilityRole="radiogroup" accessibilityLabel="펜 굵기">
          {PEN_WIDTHS.map((w) => {
            const selected = pen.width === w.value;
            return (
              <Pressable
                key={w.value}
                accessibilityRole="radio"
                accessibilityLabel={w.label}
                accessibilityState={{ selected }}
                hitSlop={4}
                onPress={() => pick({ width: w.value })}
                style={[styles.pill, selected && styles.pillOn]}>
                <View
                  style={{
                    width: w.dot,
                    height: w.dot,
                    borderRadius: w.dot / 2,
                    backgroundColor: colors.ink,
                  }}
                />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.tools}>
          <Tool
            label="지우개"
            Icon={EraserIcon}
            selected={pen.erase}
            onPress={() => pick({ erase: !pen.erase })}
          />
          <Tool label="실행 취소" Icon={UndoIcon} disabled={!canUndo} onPress={onUndo} />
          <Tool label="모두 지우기" Icon={TrashIcon} disabled={!canClear} onPress={onClear} />
        </View>
      </View>
    </View>
  );
}

const COLOR_NAMES: Record<(typeof PEN_COLORS)[number], string> = {
  '#23252B': '검정',
  '#EB6B5B': '빨강',
  '#F2B84B': '노랑',
  '#6FAE7A': '초록',
  '#5B95D6': '파랑',
  '#9B6FD6': '보라',
  '#FFFFFF': '흰색',
};

function Tool({
  label,
  Icon,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  Icon: FC<SvgProps>;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}): ReactNode {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tool,
        selected && styles.pillOn,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Icon width={20} height={20} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swatchRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.focus,
    borderColor: 'transparent',
  },
  swatchRingOn: {
    borderColor: colors.ink,
  },
  swatch: {
    width: 25,
    height: 25,
    borderRadius: 12.5,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  widths: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  pill: {
    width: 28,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.hairline,
    borderColor: 'transparent',
  },
  pillOn: {
    backgroundColor: colors.highlight,
    borderColor: colors.line,
  },
  tools: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tool: {
    width: 30,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.hairline,
    borderColor: 'transparent',
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.3,
  },
});
