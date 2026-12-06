import { router, type Href } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useDrawings } from '@/features/drawing/hooks/useDrawings';
import { PET_IMAGES } from '@/features/pet/display';
import { usePet } from '@/features/pet/hooks/usePet';
import { useTodayTopic } from '@/features/topic/hooks/useTopic';
import {
  HomeWidgetPreviews,
  LockWidgetPreview,
  TopicWidgetPreviews,
} from '@/features/widget/components/WidgetPreviews';
import { buildWidgetProps } from '@/features/widget/data';
import { widgetsSupported } from '@/features/widget/sync';
import { useNow } from '@/hooks/useNow';
import { spacing } from '@/theme';

/** 위젯 미리보기 (Figma 142:131, 142:217). 지금 데이터로 그린 위젯 */
export default function WidgetsScreen() {
  const nowTs = useNow();
  const { data: couple } = useCouple();
  const partnerName = usePartnerName();
  const { data: pet } = usePet();
  const { data: today } = useTodayTopic();
  const { data: partnerDrawings } = useDrawings('partner');

  const topic = today?.topic ?? null;
  const drawing = partnerDrawings?.pages[0]?.items[0]?.image ?? null;
  const topicImage = topic?.revealed
    ? (topic.partner?.image ?? null)
    : (topic?.mine?.image ?? null);
  const images = {
    pet: pet?.hatched && pet.species ? PET_IMAGES[pet.species] : null,
    drawing,
    topic: topicImage,
  };
  const props = buildWidgetProps(
    {
      startedAt: couple?.startedAt ?? null,
      partnerName,
      pet: pet ?? null,
      today: today ?? null,
      // 미리보기에서는 경로 대신 있음/없음만 쓰임
      images: { pet: null, drawing, topic: topicImage },
    },
    nowTs,
  );
  const go = (path: Href) => router.push(path);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScreenHeader title="위젯 미리보기" back />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppText variant="callout" color="inkSecondary">
          지금 데이터로 그린 위젯이에요. 누르면 앱의 해당 화면으로 이동해요.
        </AppText>
        {!widgetsSupported ? (
          <AppText variant="footnote" color="primary">
            실제 위젯은 iOS 개발 빌드에서 홈 화면에 추가할 수 있어요. (Expo Go와 Android는 아직
            미리보기만)
          </AppText>
        ) : null}

        <AppText variant="headline" accessibilityRole="header" style={styles.section}>
          홈 화면 위젯
        </AppText>
        <AppText variant="callout" color="inkSecondary">
          상대가 그린 최신 그림 + D+N. 그림을 받으면 갱신돼요.
        </AppText>
        <HomeWidgetPreviews props={props} images={images} onPress={go} />

        <AppText variant="headline" accessibilityRole="header" style={styles.section}>
          오늘의 주제 위젯
        </AppText>
        <AppText variant="callout" color="inkSecondary">
          아침엔 주제, 한 명이 그리면 진행 상태, 둘 다 그리면 상대 그림으로 바뀌어요.
        </AppText>
        <TopicWidgetPreviews props={props} images={images} onPress={() => go('/topic')} />

        <AppText variant="headline" accessibilityRole="header" style={styles.section}>
          잠금화면 위젯
        </AppText>
        <AppText variant="callout" color="inkSecondary">
          iOS 16 이상. 작은 크기에 흑백으로 표시돼요.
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
