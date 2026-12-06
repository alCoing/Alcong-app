import type { WeekDay } from '@/components/ui/WeekStrip';
import { parseDateKey } from '@/lib/date';
import type { DateKey, TopicDay, TopicDayStatus } from '@/types';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** "화" */
export function weekdayOf(date: DateKey): string {
  return WEEKDAYS[parseDateKey(date).getDay()];
}

/** 주제 카드 날짜 "26.11.24 화" */
export function formatTopicDate(date: DateKey): string {
  const d = parseDateKey(date);
  return `${pad(d.getFullYear() % 100)}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${weekdayOf(date)}`;
}

/** 최근 7일을 진행 표시로 (둘 다 완료한 날만 "완료") */
export function toWeekDays(week: readonly TopicDay[], today: DateKey): WeekDay[] {
  return week.map((day) => ({
    label: weekdayOf(day.date),
    isToday: day.date === today,
    state:
      day.status === 'both'
        ? 'done'
        : day.date === today
          ? 'today'
          : day.date < today
            ? 'missed'
            : 'future',
  }));
}

/** 달력 표시: 둘 다 / 한 명만 */
export function toCalendarMarks(days: readonly TopicDay[]): Record<DateKey, 'both' | 'one'> {
  const marks: Record<DateKey, 'both' | 'one'> = {};
  for (const day of days) {
    const mark = MARK[day.status];
    if (mark) marks[day.date] = mark;
  }
  return marks;
}

const MARK: Record<TopicDayStatus, 'both' | 'one' | null> = {
  both: 'both',
  mine: 'one',
  partner: 'one',
  none: null,
};
