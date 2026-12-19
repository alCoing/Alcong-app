import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Mascot } from '@/components/mascot/Mascot';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { ErrorState } from '@/components/ui/ErrorState';
import { MonthCalendar } from '@/components/ui/MonthCalendar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTabBarInset } from '@/components/ui/TabBar';
import { DateRecordCard } from '@/features/date/components/DateRecordCard';
import { StatBox } from '@/features/date/components/StatBox';
import { useDateMonth } from '@/features/date/hooks/useDates';
import {
  datesByDay,
  isFutureMonth,
  itemsOnDay,
  monthStartKey,
  shiftMonth,
  summarizeMonth,
  toYearMonth,
} from '@/features/date/records';
import { now } from '@/lib/clock';
import { formatShortDate } from '@/lib/date';
import { formatDistance } from '@/lib/dateFormat';
import { colors, spacing } from '@/theme';
import type { DateKey, DateListItem } from '@/types';

/** 기록 탭: 월 이동 달력, 월 요약, 그 달의 데이트 카드 목록 */
export default function RecordsScreen() {
  const tabInset = useTabBarInset();
  const [month, setMonth] = useState(() => toYearMonth(now()));
  const [day, setDay] = useState<DateKey | null>(null);

  const { data, isPending, isError, refetch, isRefetching, isPlaceholderData } =
    useDateMonth(month);
  // 달을 옮기는 동안 보이는 이전 달 데이터는 달력 표시와 요약에 쓰지 않는다
  const items = useMemo(() => (isPlaceholderData ? [] : (data ?? [])), [data, isPlaceholderData]);

  const marks = useMemo(() => datesByDay(items), [items]);
  const summary = useMemo(() => summarizeMonth(items), [items]);
  const visible = useMemo(() => itemsOnDay(items, day), [items, day]);

  const thisMonth = toYearMonth(now()) === month;
  const goToMonth = (next: string) => {
    setMonth(next);
    setDay(null);
  };

  const open = (item: DateListItem) =>
    item.status === 'ACTIVE'
      ? router.push('/date/active')
      : router.push({ pathname: '/date/[id]', params: { id: item.id } });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="기록" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabInset }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isPlaceholderData}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
          />
        }>
        <MonthCalendar
          month={monthStartKey(month)}
          marks={marks}
          selected={day}
          labels={{ both: '데이트한 날', one: '' }}
          onSelectDate={(d) => setDay((cur) => (cur === d ? null : d))}
          onPrevMonth={() => goToMonth(shiftMonth(month, -1))}
          onNextMonth={
            isFutureMonth(shiftMonth(month, 1), now())
              ? undefined
              : () => goToMonth(shiftMonth(month, 1))
          }
        />

        {isError ? (
          <ErrorState
            title="기록을 불러오지 못했어요"
            retrying={isRefetching}
            onRetry={() => void refetch()}
          />
        ) : isPending ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.stats}>
              <StatBox label="데이트" value={`${summary.count}번`} />
              <StatBox label="총 거리" value={formatDistance(summary.distanceM)} />
              <StatBox label="사진" value={`${summary.photoCount}장`} />
            </View>

            {day ? (
              <View style={styles.filter}>
                <AppText variant="cardTitle">{formatShortDate(day)}</AppText>
                <Chip onPress={() => setDay(null)}>전체 보기</Chip>
              </View>
            ) : null}

            {isPlaceholderData ? null : visible.length > 0 ? (
              <View style={styles.list}>
                {visible.map((item) => (
                  <DateRecordCard key={item.id} item={item} onPress={() => open(item)} />
                ))}
              </View>
            ) : (
              <View style={styles.empty}>
                <Mascot pose="sleep" size={120} />
                <AppText color="inkSecondary" align="center">
                  {day
                    ? '이 날은 데이트 기록이 없어요.'
                    : thisMonth
                      ? '이번 달 데이트 기록이 아직 없어요. 첫 데이트를 시작해 봐요!'
                      : '이 달에는 데이트 기록이 없어요.'}
                </AppText>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { gap: spacing.sm, paddingHorizontal: spacing.screen },
  center: { paddingVertical: spacing.xxl, alignItems: 'center' },
  stats: { flexDirection: 'row', gap: spacing.sm },
  filter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  list: { gap: spacing.sm },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl },
});
