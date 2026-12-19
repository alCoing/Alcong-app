import { StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/theme';

/** 숫자 하나와 이름 (이동 거리 · 1.2km) */
export function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <Card rounded="note" style={styles.box} accessibilityLabel={`${label} ${value}`}>
      <AppText variant="footnote" color="inkTertiary" align="center">
        {label}
      </AppText>
      <AppText variant="subtitle" align="center">
        {value}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs },
});
