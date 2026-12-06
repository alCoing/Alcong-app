import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, type ColorToken } from '@/theme';

type Props = {
  label: string;
  /** 0~1 */
  ratio: number;
  /** 오른쪽 값 글자 (예: "35%", "60/100") */
  valueText: string;
  /** 채움 색 (배고픔 hunger, 애정도 primary, 경험치 leaf) */
  color: ColorToken;
};

/** 펫 상태 막대 (Figma Stats Card 131:328: 막대 높이 14, r7, 채움 + 텍스처) */
export function StatBar({ label, ratio, valueText, color }: Props) {
  const clamped = Math.max(0, Math.min(1, ratio));

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100), text: valueText }}>
      <View style={styles.labels}>
        <AppText>{label}</AppText>
        <AppText variant="callout" color="inkTertiary">
          {valueText}
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: colors[color] }]}>
          <PencilTexture />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  labels: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  track: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  fill: {
    height: '100%',
    overflow: 'hidden',
  },
});
