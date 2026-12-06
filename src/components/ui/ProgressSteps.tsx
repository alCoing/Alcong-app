import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors } from '@/theme';

type Props = {
  steps: readonly string[];
  /** 현재 단계 (0부터) */
  current: number;
};

/**
 * 온보딩 상단 진행 표시 (Figma 136:3~136:8).
 * 현재 단계까지 핑크로 채우고, 라벨은 현재 단계만 핑크.
 */
export function ProgressSteps({ steps, current }: Props) {
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityLabel={`${steps.length}단계 중 ${current + 1}단계: ${steps[current]}`}>
      {steps.map((label, index) => {
        const reached = index <= current;
        return (
          <View key={label} style={styles.step}>
            <View style={[styles.bar, reached && styles.barReached]}>
              {reached ? <PencilTexture /> : null}
            </View>
            <AppText variant="footnote" color={index === current ? 'primary' : 'inkFaint'}>
              {label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  step: {
    flex: 1,
    gap: 6,
  },
  bar: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  barReached: {
    backgroundColor: colors.primary,
  },
});
