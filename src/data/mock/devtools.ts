/**
 * 개발자 패널이 쓰는 목업 조작 (목업 전용). 서버 구현에는 없습니다.
 */
import { getClockOffset, now, setClockOffset } from '@/lib/clock';

import { mockCoupleRepository } from './couple.repository';
import { replaceDateRecords } from './dateDb';
import { createSampleDates } from './dateSeed';
import { replaceNotebookPages } from './notebookDb';
import { createSampleNotebook } from './notebookSeed';
import { emptyDb, isFailingReads, mutateDbNow, replaceDb, setFailReads } from './db';
import {
  partnerAcceptInvite,
  partnerAddPhoto,
  partnerEndDate,
  partnerAddSticker,
  partnerWriteNote,
  partnerStartDate,
  partnerSendMessage,
  partnerSetMood,
  partnerSetOnline,
  stopPartner,
} from './partner';
import { mockRealtime } from './realtime';
import { MOCK_CODES, runScheduled } from './rules';
import { createSampleDb } from './seed';

export const mockDevtools = {
  /** 테스트 초대 코드 */
  testCodes: MOCK_CODES,

  /** 온보딩을 건너뛰고 샘플 커플 상태로 시작 (시간 오프셋은 유지) */
  async startSample() {
    stopPartner();
    await replaceDb(createSampleDb(now(), getClockOffset()));
    const dates = createSampleDates(now());
    await replaceDateRecords(dates);
    await replaceNotebookPages(createSampleNotebook(dates));
    mockRealtime.setPartnerPresence({ online: true, screen: 'home' });
  },

  /** 시간을 앞으로 돌리고, 그 사이 생긴 알림을 냄 */
  async advanceTime(ms: number) {
    const created = await mutateDbNow((db) => {
      db.clockOffset += ms;
      setClockOffset(db.clockOffset);
      return runScheduled(db);
    });
    created.forEach((n) => mockRealtime.emit({ type: 'notification.new', notification: n }));
  },

  async resetTime() {
    await mutateDbNow((db) => {
      db.clockOffset = 0;
      setClockOffset(0);
    });
  },

  /** 불러오기 실패 흉내 (오류 화면 확인용) */
  failReads: { get: isFailingReads, set: setFailReads },

  /** 모든 목업 데이터 지우기 */
  async resetAll() {
    stopPartner();
    await replaceDb(emptyDb());
    await replaceDateRecords([]);
    await replaceNotebookPages([]);
    mockRealtime.setPartnerPresence({ online: true, screen: 'home' });
  },

  partner: {
    /** 상대가 내 코드를 입력함. 내 코드가 없으면 먼저 만듦 */
    async acceptInvite() {
      await mockCoupleRepository.createInvite();
      return partnerAcceptInvite();
    },
    sendMessage: () => partnerSendMessage(),
    setMood: () => partnerSetMood(),
    startDate: partnerStartDate,
    endDate: partnerEndDate,
    addDatePhoto: partnerAddPhoto,
    writeNote: () => partnerWriteNote(),
    addSticker: () => partnerAddSticker(),
    setOnline: partnerSetOnline,
    isOnline: () => mockRealtime.getPartnerPresence().online,
  },
};
