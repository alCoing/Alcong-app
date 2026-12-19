import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { HomeWidgetPreviews, LockWidgetPreview } from '@/features/widget/components/WidgetPreviews';
import { buildWidgetProps } from '@/features/widget/data';
import { useWidgetSource } from '@/features/widget/hooks/useWidgetSync';
import { widgetsSupported } from '@/features/widget/sync';
import { useNow } from '@/hooks/useNow';
import { spacing } from '@/theme';

/** 위젯 미리보기 (Figma 142:131). 지금 데이터로 그린 위젯 */
export default function WidgetsScreen() {
  const nowTs = useNow();
  const props = buildWidgetProps(useWidgetSource(), nowTs);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScreenHeader title="위젯 미리보기" back />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppText variant="callout" color="inkSecondary">
          지금 데이터로 그린 위젯이에요. 누르면 앱 홈으로 이동해요.
        </AppText>
        {!widgetsSupported ? (
          <AppText variant="footnote" color="primary">
            실제 위젯은 개발 빌드에서 홈 화면에 추가할 수 있어요. (Expo Go에서는 미리보기만)
          </AppText>
        ) : null}

        <AppText variant="headline" accessibilityRole="header" style={styles.section}>
          홈 화면 위젯
        </AppText>
        <AppText variant="callout" color="inkSecondary">
          소형은 D+N, 중형은 D+N과 최근 데이트예요. 데이트 중에는 시작 시각이 함께 보여요. D+N은
          자정마다 하루씩 늘어나요.
        </AppText>
        <HomeWidgetPreviews props={props} onPress={() => router.push('/')} />

        <AppText variant="headline" accessibilityRole="header" style={styles.section}>
          잠금화면 위젯
        </AppText>
        <AppText variant="callout" color="inkSecondary">
          iOS 16 이상. 우리가 만난 지 D+N을 작은 크기에 흑백으로 보여 줘요.
        </AppText>
        <LockWidgetPreview props={props} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
    gap: spacing.sm,
  },
  section: {
    marginTop: spacing.lg,
  },
});
