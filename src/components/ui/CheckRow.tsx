import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { SketchBorder } from '@/components/ui/SketchBorder';
import { colors, radius, spacing } from '@/theme';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
};

/** 체크 상자 + 글자 한 줄 (약관 동의). 상자는 손그림 테두리, 체크하면 핑크로 채운다 */
export function CheckRow({ checked, onChange, label }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => onChange(!checked)}
      style={styles.row}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? (
          <AppText variant="callout" color="white" style={styles.mark}>
            ✓
          </AppText>
        ) : null}
        <SketchBorder radius={radius.note} />
      </View>
      <AppText variant="body" style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  box: {
    width: 26,
    height: 26,
    borderRadius: radius.note,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.primary },
  mark: { lineHeight: 20 },
  label: { flex: 1 },
});
