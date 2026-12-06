import type { TopicRepository } from '@/data/repositories';
import { MINUTE, now } from '@/lib/clock';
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

/** 콕 찌르기 간격 */
export const POKE_INTERVAL_MS = 10 * MINUTE;

// 목업이라 앱을 다시 켜면 초기화돼도 괜찮음
let lastPokeAt = -Infinity;

/** 테스트용 */
export function resetPokeForTest() {
  lastPokeAt = -Infinity;
}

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

  poke: () =>
    readDb((db) => {
      requireCouple(db);
      const t = now();
      if (t - lastPokeAt < POKE_INTERVAL_MS) {
        return { ok: false as const, retryAt: lastPokeAt + POKE_INTERVAL_MS };
      }
      // 실제로는 서버가 상대에게 푸시를 보냄. 목업에는 받는 기기가 없음
      lastPokeAt = t;
      return { ok: true as const };
    }),
};
