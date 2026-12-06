import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { useTabBarInset } from '@/components/ui/TabBar';
import { colors, spacing } from '@/theme';

type Props = {
  title: string;
  /** 구현 예정 단계 안내 */
  note?: string;
};

/** 0단계용 빈 화면. 각 단계에서 실제 화면으로 교체합니다. */
export function PlaceholderScreen({ title, note }: Props) {
  const bottomInset = useTabBarInset();

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={[styles.content, { paddingBottom: bottomInset }]}>
        <AppText variant="title">{title}</AppText>
        {note ? (
          <AppText variant="callout" color="inkTertiary" style={styles.note}>
            {note}
          </AppText>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
  },
  note: {
    marginTop: spacing.xs,
  },
});
