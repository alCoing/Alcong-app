import type { MoodRepository } from '@/data/repositories';
import { dateKey } from '@/lib/date';
import type { TodayMood } from '@/types';

import { mutateDb, readDb, type MockDb } from './db';
import { hasCouple, requireCouple } from './guards';

function todayMood(db: MockDb): TodayMood {
  const date = dateKey();
  const m = db.moods[date] ?? {};
  return { date, mine: m.me ?? null, partner: m.partner ?? null };
}

export const mockMoodRepository: MoodRepository = {
  getToday: () => readDb((db) => (hasCouple(db) ? todayMood(db) : null)),

  set: (mood) =>
    mutateDb((db) => {
      requireCouple(db);
      const date = dateKey();
      db.moods[date] = { ...db.moods[date], me: mood };
      return todayMood(db);
    }),
};
