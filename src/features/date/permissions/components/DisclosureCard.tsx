import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/theme';

export interface DisclosureRow {
  label: string;
  text: string;
}

/**
 * 권한 안내의 설명 카드: 수집하는 정보, 쓰는 곳, 기록하는 때, 보이는 사람.
 * Android 필수 고지(앱 안에서 시스템 팝업 전에 용도를 먼저 알리기)를 이 카드가 맡는다.
 */
export function DisclosureCard({ rows }: { rows: DisclosureRow[] }) {
  return (
    <Card rounded="cardLarge" style={styles.card}>
      {rows.map((row) => (
        <View
          key={row.label}
          style={styles.row}
          accessible
          accessibilityLabel={`${row.label}. ${row.text}`}>
          <AppText variant="callout" color="primary" style={styles.label}>
            {row.label}
          </AppText>
          <AppText variant="callout" color="inkSecondary" style={styles.text}>
            {row.text}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  label: { width: 72 },
  text: { flex: 1 },
});
