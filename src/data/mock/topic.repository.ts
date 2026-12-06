import type { TopicRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import { addDays, dateKey } from '@/lib/date';
import type { TopicDay } from '@/types';

import { mutateDb, readDb } from './db';
import { hasCouple, MockServerError, requireCouple } from './guards';
import { mockRealtime } from './realtime';
import {
  ensureTopic,
  gainExp,
  rewardIfBoth,
  streakOf,
  toTopic,
  toTopicDay,
  topicTitleOn,
} from './rules';

export const mockTopicRepository: TopicRepository = {
  getToday: () =>
    mutateDb((db) => {
      if (!hasCouple(db)) return null;
      const t = now();
      const entry = ensureTopic(db, t)!;
      const today = dateKey(t);
      const week: TopicDay[] = [];
      for (let i = 6; i >= 0; i--) {
        const date = addDays(today, -i);
        const e = db.topics[date];
        week.push(e ? toTopicDay(e) : { date, title: topicTitleOn(db, date), status: 'none' });
      }
      return { topic: toTopic(entry), streak: streakOf(db.topics, t), week };
    }),

  async submit(image) {
    const result = await mutateDb((db) => {
      requireCouple(db);
      const entry = ensureTopic(db)!;
      if (entry.mine) throw new MockServerError('conflict', '오늘의 주제는 이미 제출했어요');
      entry.mine = { image, at: now() };
      gainExp(db, 0, 'me');
      const revealed = rewardIfBoth(db, entry.date);
      return { topic: toTopic(entry), revealed };
    });
    if (result.revealed) mockRealtime.emit({ type: 'topic.revealed' });
    return result.topic;
  },

  getMonth: (yyyyMM) =>
    readDb((db) => {
      if (!hasCouple(db)) return [];
      return Object.values(db.topics)
        .filter((e) => e.date.startsWith(`${yyyyMM}-`))
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(toTopicDay);
    }),

  getByDate: (date) =>
    readDb((db) => {
      if (!hasCouple(db)) return null;
      const e = db.topics[date];
      return e ? toTopic(e) : null;
    }),
};
