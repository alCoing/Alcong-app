import type { CoupleRepository } from '@/data/repositories';
import { normalizeCode } from '@/lib/inviteCode';
import type { Couple, EnterCodeResult } from '@/types';

import type { ApiCouple, ApiInviteCode } from './apiTypes';
import { isApiError } from './errors';
import { api } from './http';
import { toCouple, toEnterCodeError, toInvite } from './mappers';

/** 서버의 5회 연속 실패 제한 (응답에 값이 없을 때 쓰는 기본값) */
const DEFAULT_MAX_FAILS = 5;

async function fetchCouple(): Promise<Couple | null> {
  try {
    return toCouple(await api.get<ApiCouple>('/couple'));
  } catch (e) {
    if (isApiError(e, 'COUPLE_NOT_FOUND')) return null;
    throw e;
  }
}

export const remoteCoupleRepository: CoupleRepository = {
  getMyCouple: fetchCouple,

  async createInvite() {
    // 유효한 코드가 있으면 그대로 (새로 만들면 이전 코드가 무효가 됨)
    try {
      return toInvite(await api.get<ApiInviteCode>('/couple/invite-codes/current'));
    } catch (e) {
      if (!isApiError(e, 'NOT_FOUND', 'CODE_NOT_FOUND')) throw e;
    }
    return toInvite(await api.post<ApiInviteCode>('/couple/invite-codes'));
  },

  async enterCode(input): Promise<EnterCodeResult> {
    try {
      await api.post('/couple/join', { code: normalizeCode(input) });
      return { ok: true };
    } catch (e) {
      const error = isApiError(e) ? toEnterCodeError(e) : null;
      if (!isApiError(e) || !error) throw e;
      const failCount = Number(e.details.failedAttempts ?? 0);
      const maxFails = Number(e.details.maxAttempts ?? DEFAULT_MAX_FAILS);
      const retryAfter = Number(e.details.retryAfterSeconds ?? 0);
      return {
        ok: false,
        error,
        // 잠기면 횟수는 0으로 돌아감
        failCount: error === 'locked' ? 0 : failCount,
        maxFails,
        lockedUntil: error === 'locked' ? Date.now() + retryAfter * 1000 : null,
      };
    }
  },

  async updateInfo(input) {
    if (input.startedAt !== undefined) await api.patch('/couple', { startedAt: input.startedAt });
    if (input.partnerNickname !== undefined) {
      // 빈 문자열이면 서버가 상대 이름을 씀
      await api.patch('/couple/me', {
        nicknameForPartner: input.partnerNickname?.trim() ?? '',
      });
    }
    const couple = await fetchCouple();
    if (!couple) throw new Error('커플 정보를 불러오지 못했어요');
    return couple;
  },

  async disconnect() {
    await api.delete('/couple');
  },
};
