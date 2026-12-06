import type { CoupleRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import { dateKey, parseDateKey } from '@/lib/date';
import { isCompleteCode, normalizeCode } from '@/lib/inviteCode';
import type { EnterCodeError, EnterCodeResult } from '@/types';

import { mutateDb, newPet, readDb } from './db';
import { hasCouple, MockServerError, requireCouple, requireUser, toCouple } from './guards';
import { stopPartner } from './partner';
import {
  CODE_TTL_MS,
  generateCode,
  LOCK_MS,
  MAX_FAILS,
  MOCK_CODES,
  runScheduled,
  startCouple,
} from './rules';

/** 애칭 최대 글자 수 */
const NICKNAME_MAX = 10;

/** `YYYY-MM-DD` 형식의 실제 날짜이고 오늘 이후가 아닌지 */
function isValidPastDate(key: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  if (dateKey(parseDateKey(key).getTime()) !== key) return false;
  return key <= dateKey();
}

export const mockCoupleRepository: CoupleRepository = {
  getMyCouple: () => readDb((db) => (hasCouple(db) ? toCouple(db) : null)),

  createInvite: () =>
    mutateDb((db) => {
      requireUser(db);
      if (db.couple) throw new MockServerError('conflict', '이미 커플로 연결돼 있어요');
      if (db.invite && db.invite.expiresAt > now()) return db.invite;
      db.invite = { code: generateCode(), expiresAt: now() + CODE_TTL_MS };
      return db.invite;
    }),

  enterCode: (input) =>
    mutateDb((db): EnterCodeResult => {
      requireUser(db);
      if (db.couple) throw new MockServerError('conflict', '이미 커플로 연결돼 있어요');
      const t = now();
      const fail = (error: EnterCodeError, count: boolean): EnterCodeResult => {
        if (count) {
          db.codeFails += 1;
          if (db.codeFails >= MAX_FAILS) {
            db.codeFails = 0;
            db.codeLockUntil = t + LOCK_MS;
            error = 'locked';
          }
        }
        return {
          ok: false,
          error,
          failCount: db.codeFails,
          maxFails: MAX_FAILS,
          lockedUntil: db.codeLockUntil > t ? db.codeLockUntil : null,
        };
      };

      if (db.codeLockUntil > t) return fail('locked', false);
      const code = normalizeCode(input);
      if (db.invite && code === db.invite.code) return fail('self', false);
      const status = isCompleteCode(code) ? MOCK_CODES[code] : undefined;
      if (!status) return fail('invalid', true);
      if (status !== 'valid') return fail(status, true);

      startCouple(db, t);
      return { ok: true };
    }),

  updateInfo: (input) =>
    mutateDb((db) => {
      const couple = requireCouple(db);
      if (input.startedAt !== undefined) {
        if (!isValidPastDate(input.startedAt)) {
          throw new MockServerError('conflict', '사귄 날짜를 다시 확인해 주세요');
        }
        couple.startedAt = input.startedAt;
      }
      if (input.partnerNickname !== undefined) {
        const name = input.partnerNickname?.trim().slice(0, NICKNAME_MAX);
        couple.partnerNickname = name || null;
      }
      // 사귄 날짜를 넣으면 커플 정보 입력 완료 (애칭은 선택)
      couple.setupDone = couple.startedAt !== null;
      runScheduled(db);
      return toCouple(db);
    }),

  disconnect: () =>
    mutateDb((db) => {
      requireCouple(db);
      stopPartner();
      // 보관 기간과 복구 정책은 명세서에서 미확정이라 바로 지움
      db.couple = null;
      db.pet = newPet();
      db.strokes = {};
      db.drawings = [];
      db.messages = [];
      db.topics = {};
      db.moods = {};
    }),
};
