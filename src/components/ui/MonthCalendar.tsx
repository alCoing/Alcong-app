import dayjs from 'dayjs';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors } from '@/theme';

/** both: 둘 다 완료, one: 한 명만 */
export type DayMark = 'both' | 'one';

type Props = {
  /** 보여 줄 달 (그 달의 아무 날, YYYY-MM-DD) */
  month: string;
  /** 날짜(YYYY-MM-DD)별 표시 */
  marks: Record<string, DayMark>;
  /** 오늘 (기본: 실제 오늘) */
  today?: string;
  /** 고른 날짜 — 진한 핑크로 칠함 (없으면 오늘을 칠함) */
  selected?: string | null;
  onSelectDate?: (date: string) => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  /** 표시 이름 (접근성 라벨과 범례). 빈 글자는 범례에서 뺀다. 기본은 "둘 다 완료" / "한 명만" */
  labels?: { both: string; one: string };
};

const DEFAULT_LABELS = { both: '둘 다 완료', one: '한 명만' };
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/**
 * 월간 달력 (Figma 138:346에서 가져온 모양).
 * Figma의 동그라미는 손그림이지만, 여기서는 같은 색의 원으로 그립니다.
 * TODO: 손그림 동그라미 SVG가 준비되면 교체
 */
export function MonthCalendar({
  month,
  marks,
  today,
  selected,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  labels = DEFAULT_LABELS,
}: Props) {
  const first = dayjs(month).startOf('month');
  const todayKey = today ?? dayjs().format('YYYY-MM-DD');
  const activeKey = selected ?? todayKey;
  const cells: (string | null)[] = [
    ...Array.from({ length: first.day() }, () => null),
    ...Array.from({ length: first.daysInMonth() }, (_, i) =>
      first.add(i, 'day').format('YYYY-MM-DD'),
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <Card rounded="button" style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="이전 달"
          disabled={!onPrevMonth}
          onPress={onPrevMonth}
          hitSlop={12}>
          <AppText variant="subtitle">‹</AppText>
        </Pressable>
        <AppText variant="subtitle" accessibilityRole="header">
          {first.format('YYYY. M월')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="다음 달"
          disabled={!onNextMonth}
          onPress={onNextMonth}
          hitSlop={12}>
          <AppText variant="subtitle">›</AppText>
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map((w, i) => (
          <AppText
            key={w}
            variant="callout"
            color={i === 0 ? 'primary' : 'inkTertiary'}
            align="center"
            style={styles.col}>
            {w}
          </AppText>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((date, i) => {
          if (!date) return <View key={`e${i}`} style={styles.dayCell} />;
          const mark = marks[date];
          const isActive = date === activeKey;
          const isFuture = date > todayKey;
          return (
            <Pressable
              key={date}
              disabled={!onSelectDate || isFuture}
              onPress={() => onSelectDate?.(date)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${dayjs(date).format('M월 D일')}${mark === 'both' ? `, ${labels.both}` : mark === 'one' ? `, ${labels.one}` : ''}`}
              style={styles.dayCell}>
              <View
                style={[
                  styles.marker,
                  mark === 'both' && styles.markerBoth,
                  mark === 'one' && styles.markerOne,
                  isActive && styles.markerToday,
                ]}>
                {mark === 'both' || isActive ? <PencilTexture /> : null}
                <AppText color={isActive ? 'white' : isFuture ? 'inkFaint' : 'ink'}>
                  {dayjs(date).date()}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legend}>
        {labels.both ? (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.legendBoth]} />
            <AppText variant="footnote" color="inkSecondary">
              {labels.both}
            </AppText>
          </View>
        ) : null}
        {labels.one ? (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.legendOne]} />
            <AppText variant="footnote" color="inkSecondary">
              {labels.one}
            </AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 11,
    paddingTop: 12,
    paddingBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  week: {
    flexDirection: 'row',
    marginTop: 14,
  },
  col: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  markerBoth: {
    backgroundColor: colors.primaryPale,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  markerOne: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  markerToday: {
    backgroundColor: colors.primary,
    borderWidth: 2.4,
    borderColor: colors.ink,
  },
  legend: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 8,
    paddingHorizontal: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendBoth: {
    backgroundColor: colors.primaryPale,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  legendOne: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.dashed,
    borderColor: colors.primary,
  },
});
