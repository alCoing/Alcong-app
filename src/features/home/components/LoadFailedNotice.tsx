import { ActivityIndicator, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { colors, spacing } from '@/theme';

/**
 * 홈 일부 내용을 불러오지 못했을 때 위쪽 안내 (Figma 없음).
 * 나머지 카드는 그대로 보여 주고, 여기서 한꺼번에 다시 불러옵니다.
 */
export function LoadFailedNotice({
  retrying,
  onRetry,
}: {
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <Card style={styles.card} accessibilityLiveRegion="polite">
      <AppText variant="label" color="inkSecondary" style={styles.text}>
        일부 내용을 불러오지 못했어요
      </AppText>
      {retrying ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Chip height={30} onPress={onRetry}>
          다시 시도
        </Chip>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  text: {
    flex: 1,
  },
});
