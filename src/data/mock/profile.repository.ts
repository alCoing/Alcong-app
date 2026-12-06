import type { ProfileRepository } from '@/data/repositories';

import { mutateDb, readDb } from './db';
import { MockServerError, requireCouple, requireUser, toCouple } from './guards';

/** 이름 최대 글자 수 */
const NAME_MAX = 10;

export const mockProfileRepository: ProfileRepository = {
  getMe: () => readDb((db) => db.user),

  updateName: (name) =>
    mutateDb((db) => {
      const user = requireUser(db);
      const trimmed = name.trim().slice(0, NAME_MAX);
      if (!trimmed) throw new MockServerError('conflict', '이름을 입력해 주세요');
      user.name = trimmed;
      return user;
    }),

  updatePhoto: (uri) =>
    mutateDb((db) => {
      const user = requireUser(db);
      user.photo = uri;
      return user;
    }),

  updateCouplePhoto: (uri) =>
    mutateDb((db) => {
      requireCouple(db).photo = uri;
      return toCouple(db);
    }),
};
