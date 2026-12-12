import type { TopicRepository } from '@/data/repositories';
import type { DateKey, Topic, TopicDay } from '@/types';

import type {
  ApiCouple,
  ApiHistoryDetail,
  ApiHistoryMonth,
  ApiTodayTopic,
  ApiWeek,
} from './apiTypes';
import { isApiError, notSupported } from './errors';
import { api } from './http';
import { getMyId } from './identity';
import { ms, toDayStatus, toTopic } from './mappers';
import { uploadImage } from './upload';

async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (isApiError(e, 'COUPLE_NOT_FOUND', 'TOPIC_NOT_FOUND')) return null;
    throw e;
  }
}

/** 그날 내가 그렸는지. 서버의 날짜별 상태 `ONE`은 누가 그렸는지 알려 주지 않아서 상세로 확인 */
async function mineSubmittedOn(date: DateKey): Promise<boolean> {
  const detail = await api.get<ApiHistoryDetail>(`/topics/history/${date}`);
  const myId = getMyId();
  const mine = detail.entries.find((e) => e.userId === myId) ?? detail.entries[0];
  return !!mine?.submitted;
}

export const remoteTopicRepository: TopicRepository = {
  async getToday() {
    const [today, week, couple] = await Promise.all([
      orNull(api.get<ApiTodayTopic>('/topics/today')),
      orNull(api.get<ApiWeek>('/topics/week')),
      orNull(api.get<ApiCouple>('/couple')),
    ]);
    if (!today || !week) return null;

    const days: TopicDay[] = await Promise.all(
      week.days.map(async (d) => {
        let mine: boolean | null = null;
        if (d.status === 'ONE') {
          mine = d.isToday ? today.myEntry !== null : await mineSubmittedOn(d.date);
        }
        return {
          date: d.date,
          // 서버의 주간 응답에는 주제 제목이 없음
          title: d.isToday ? today.title : '',
          status: toDayStatus(d.status, mine),
        };
      }),
    );
    return { topic: toTopic(today), streak: couple?.streak ?? 0, week: days };
  },

  async submit(image): Promise<Topic> {
    const { key, width, height } = await uploadImage(image, 'DRAWING');
    const today = await api.post<ApiTodayTopic>('/topics/today/entries', {
      drawing: { imageKey: key, width, height },
    });
    return toTopic(today);
  },

  async getMonth(yyyyMM) {
    const res = await orNull(api.get<ApiHistoryMonth>('/topics/history', { month: yyyyMM }));
    if (!res) return [];
    return Promise.all(
      res.days.map(async (d) => ({
        date: d.date,
        title: d.topicTitle,
        status: toDayStatus(d.status, d.status === 'ONE' ? await mineSubmittedOn(d.date) : null),
      })),
    );
  },

  async getByDate(date) {
    const d = await orNull(api.get<ApiHistoryDetail>(`/topics/history/${date}`));
    if (!d) return null;
    const myId = getMyId();
    const mine = d.entries.find((e) => e.userId === myId) ?? null;
    const partner = d.entries.find((e) => e.userId !== myId) ?? null;
    const submission = (e: typeof mine) =>
      e?.submitted && e.submittedAt
        ? { image: e.drawing?.imageUrl ?? null, submittedAt: ms(e.submittedAt) }
        : null;
    return {
      date: d.localDate,
      title: d.title,
      // 지난 날짜의 마감은 그날 자정
      deadline: Date.parse(`${d.localDate}T00:00:00`) + 24 * 60 * 60 * 1000,
      mine: submission(mine),
      partner: submission(partner),
      revealed: d.status === 'BOTH',
    };
  },

  async poke() {
    throw notSupported('콕 찌르기');
  },
};
