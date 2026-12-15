import type { AuthRepository } from '@/data/repositories';
import type { Provider } from '@/types';

import { emptyDb, mutateDb, readDb, replaceDb } from './db';
import { stopPartner } from './partner';

/** 소셜 로그인에서 받아 온 것처럼 쓰는 내 이름 */
const MOCK_NAME: Record<Provider, string> = { kakao: '민지', apple: '민지', google: '민지' };

export const mockAuthRepository: AuthRepository = {
  signIn: (provider) =>
    mutateDb((db) => {
      db.user = { id: 'me', name: MOCK_NAME[provider], provider, photo: db.user?.photo ?? null };
      return { user: db.user };
    }),

  restoreSession: () => readDb((db) => (db.user ? { user: db.user } : null)),

  signOut: () =>
    mutateDb((db) => {
      // 로그아웃해도 커플 데이터는 서버에 남음
      db.user = null;
    }),

  async registerPushToken() {},

  async deleteAccount() {
    stopPartner();
    const offset = await readDb((db) => db.clockOffset);
    await replaceDb({ ...emptyDb(), clockOffset: offset });
  },
};
