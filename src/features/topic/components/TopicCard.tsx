import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { WeekStrip } from '@/components/ui/WeekStrip';
import { formatRemaining } from '@/lib/time';
import { borderWidth, colors, radius } from '@/theme';
import type { TodayTopic } from '@/types';

import { formatTopicDate, toWeekDays } from '../format';

type Props = {
  today: TodayTopic;
  now: number;
};

/**
 * 오늘의 주제 카드 (Figma Topic Card 131:34: 362×186, r10).
 * 날짜, 🔥연속, 남은 시간(완료하면 "완료"), 주제, 안내, 최근 7일.
 */
export function TopicCard({ today, now }: Props) {
  const { topic, streak, week } = today;
  const remaining = topic.deadline - now;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <AppText variant="label" color="primary" style={styles.date}>
          {formatTopicDate(topic.date)}
        </AppText>
        {streak > 0 ? (
          <Chip tone="pinkTexture" height={24} textVariant="footnote">
            {`${streak}일 연속`}
          </Chip>
        ) : null}
        <AppText variant="footnote" color="inkTertiary" style={styles.remaining}>
          {topic.revealed ? '완료' : remaining > 0 ? `${formatRemaining(remaining)} 남음` : '마감'}
        </AppText>
      </View>
      <AppText variant="title" accessibilityRole="header" numberOfLines={2}>
        {topic.title}
      </AppText>
      <AppText variant="label" color="inkSecondary">
        둘 다 그려야 서로의 그림이 공개돼요
      </AppText>
      <WeekStrip days={toWeekDays(week, topic.date)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.card,
    paddingHorizontal: 15,
    paddingTop: 11,
    paddingBottom: 10,
    gap: 6,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  date: {
    flex: 1,
  },
  remaining: {
    minWidth: 92,
    textAlign: 'right',
  },
});
