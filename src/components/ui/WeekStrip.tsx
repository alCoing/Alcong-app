import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors } from '@/theme';

/** done: 둘 다 완료, missed: 지난 날 못 함, today: 오늘(아직), future: 아직 안 온 날 */
export type WeekDayState = 'done' | 'missed' | 'today' | 'future';

export type WeekDay = {
  /** 요일 글자 (수, 목 …) */
  label: string;
  state: WeekDayState;
  /** 오늘이면 요일 글자를 강조 (완료한 오늘도) */
  isToday?: boolean;
};

/** 오늘의 주제 7일 진행 표시 (Figma TopicCard 131:34 안: 40×40 원, 간격 8) */
export function WeekStrip({ days }: { days: readonly WeekDay[] }) {
  return (
    <View style={styles.row}>
      {days.map((day, i) => (
        <View
          key={`${day.label}-${i}`}
          style={styles.cell}
          accessible
          accessibilityLabel={`${day.label}요일 ${STATE_LABEL[day.state]}`}>
          <View style={[styles.circle, CIRCLE_STYLE[day.state]]}>
            {day.state === 'done' ? (
              <>
                <PencilTexture />
                <AppText variant="callout" color="primary">
                  완료
                </AppText>
              </>
            ) : null}
          </View>
          <AppText
            variant="footnote"
            color={day.state === 'today' || day.isToday ? 'primary' : 'inkTertiary'}>
            {day.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const STATE_LABEL: Record<WeekDayState, string> = {
  done: '완료',
  missed: '못 함',
  today: '오늘',
  future: '',
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cell: {
    width: 40,
    alignItems: 'center',
    gap: 2,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
});

const CIRCLE_STYLE = StyleSheet.create({
  done: {
    backgroundColor: colors.primaryPale,
  },
  missed: {
    borderStyle: 'dashed',
  },
  today: {
    borderStyle: 'dashed',
    borderWidth: borderWidth.dashed,
    borderColor: colors.primary,
  },
  future: {},
});
