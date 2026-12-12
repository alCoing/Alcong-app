import type { MoodRepository } from '@/data/repositories';

import type { ApiMood } from './apiTypes';
import { isApiError } from './errors';
import { api } from './http';
import { toApiMood, toMood } from './mappers';

interface HomeMoods {
  date: string;
  moods: { me: ApiMood | null; partner: ApiMood | null };
}

// 오늘 기분만 따로 읽는 API가 없어서 홈 응답을 씀
async function getToday() {
  try {
    const home = await api.get<HomeMoods>('/home');
    return { date: home.date, mine: toMood(home.moods.me), partner: toMood(home.moods.partner) };
  } catch (e) {
    if (isApiError(e, 'COUPLE_NOT_FOUND')) return null;
    throw e;
  }
}

export const remoteMoodRepository: MoodRepository = {
  getToday,

  async set(mood) {
    const res = await api.put<{ date: string; mood: ApiMood }>('/moods/today', {
      mood: toApiMood(mood),
    });
    const home = await getToday();
    return { date: res.date, mine: mood, partner: home?.partner ?? null };
  },
};
