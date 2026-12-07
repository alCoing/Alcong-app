import dayjs from 'dayjs';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { combineImagesToPngBase64 } from '@/components/canvas/image';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { MonthCalendar } from '@/components/ui/MonthCalendar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SignedPolaroid } from '@/components/ui/SignedPolaroid';
import { useTabBarInset } from '@/components/ui/TabBar';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useMe } from '@/features/settings/hooks/useProfile';
import { formatTopicDate, toCalendarMarks } from '@/features/topic/format';
import { useTopicByDate, useTopicMonth } from '@/features/topic/hooks/useTopic';
import { useGallerySave } from '@/hooks/useGallerySave';
import { dateKey } from '@/lib/date';
import { savePngToGallery } from '@/lib/gallery';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { DateKey, Topic } from '@/types';

/** 주제 기록 (Figma 138:344): 달력 + 고른 날의 주제와 두 그림 */
export default function TopicHistoryScreen() {
  const bottomInset = useTabBarInset();
  const today = dateKey();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [picked, setPicked] = useState<DateKey | null>(null);

  const monthQuery = useTopicMonth(month);
  const days = monthQuery.data ?? [];
  // 고른 날이 없으면 이 달에 기록이 있는 마지막 날
  const lastMarked = [...days].reverse().find((d) => d.status !== 'none')?.date ?? null;
  const selected = picked?.startsWith(month) ? picked : lastMarked;

  const moveMonth = (n: number) => {
    setMonth(dayjs(`${month}-01`).add(n, 'month').format('YYYY-MM'));
    setPicked(null);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScreenHeader title="주제 기록" back />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + spacing.lg }]}
        showsVerticalScrollIndicator={false}>
        <MonthCalendar
          month={`${month}-01`}
          marks={toCalendarMarks(days)}
          today={today}
          selected={selected}
          onSelectDate={setPicked}
          onPrevMonth={() => moveMonth(-1)}
          onNextMonth={month < today.slice(0, 7) ? () => moveMonth(1) : undefined}
        />
        {monthQuery.isError && !monthQuery.data ? (
          <ErrorState
            retrying={monthQuery.isRefetching}
            onRetry={() => void monthQuery.refetch()}
          />
        ) : monthQuery.isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : selected ? (
          <DayCard date={selected} />
        ) : (
          <AppText color="inkSecondary" align="center" style={styles.empty}>
            이 달에는 기록이 없어요
          </AppText>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** 고른 날의 주제와 두 그림 (Figma Day Card 138:398) */
function DayCard({ date }: { date: DateKey }) {
  const { data: topic, isLoading, isError, refetch, isRefetching } = useTopicByDate(date);

  return (
    <View style={styles.dayCard}>
      <AppText variant="label" color="primary">
        {formatTopicDate(date)}
      </AppText>
      {isError && topic === undefined ? (
        <ErrorState retrying={isRefetching} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : topic ? (
        <DayDetail topic={topic} />
      ) : (
        <AppText color="inkSecondary">이날은 둘 다 그리지 않았어요</AppText>
      )}
    </View>
  );
}

function DayDetail({ topic }: { topic: Topic }) {
  const { width } = useWindowDimensions();
  // 카드 안쪽 폭에서 두 장 + 사이 간격
  const cardWidth = Math.floor((width - spacing.screen * 2 - 34 - spacing.xl) / 2);
  const partner = usePartnerName();
  const { data: me } = useMe();
  const { saving, save } = useGallerySave();

  const images = [topic.mine?.image, topic.partner?.image].filter((x): x is string => !!x);

  const placeholder = (submitted: boolean) => (
    <AppText variant="footnote" color="inkFaint" align="center">
      {submitted ? '공개 전이에요' : '안 그렸어요'}
    </AppText>
  );

  return (
    <>
      <AppText variant="dialogTitle" accessibilityRole="header">
        {topic.title}
      </AppText>
      <View style={styles.pair}>
        <SignedPolaroid
          width={cardWidth}
          image={topic.mine?.image ?? null}
          name={me?.name ?? '나'}
          label="나"
          placeholder={placeholder(false)}
          accessibilityLabel={topic.mine ? '내 그림' : '내 그림 없음'}
        />
        <SignedPolaroid
          width={cardWidth}
          image={topic.partner?.image ?? null}
          name={partner}
          label={partner}
          tone="primaryLight"
          placeholder={placeholder(!!topic.partner)}
          accessibilityLabel={topic.partner?.image ? `${partner} 그림` : `${partner} 그림 없음`}
        />
      </View>
      <Button
        label="한 장으로 합쳐 저장 ↓"
        variant="outline"
        size="medium"
        disabled={images.length === 0}
        loading={saving}
        onPress={() =>
          void save(() => savePngToGallery(combineImagesToPngBase64(images), `topic-${topic.date}`))
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    gap: 18,
  },
  empty: {
    marginTop: spacing.lg,
  },
  dayCard: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.button,
    paddingHorizontal: 17,
    paddingTop: 13,
    paddingBottom: 17,
    gap: spacing.sm,
  },
  pair: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
