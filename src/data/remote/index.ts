import type { Repositories } from '@/data/repositories';

import { mockDateRepository } from '@/data/mock/date.repository';
import { mockNotebookRepository } from '@/data/mock/notebook.repository';

import { remoteAuthRepository } from './auth.repository';
import { remoteChatRepository } from './chat.repository';
import { remoteCoupleRepository } from './couple.repository';
import { remoteMoodRepository } from './mood.repository';
import { remoteNotificationRepository } from './notification.repository';
import { remoteProfileRepository } from './profile.repository';

export { remoteRealtime } from './realtime';
export { onSessionExpired } from './http';

/** 서버에 아직 없는 기능 (호출하면 NOT_SUPPORTED 오류) */
export const remoteCapabilities = { removePhoto: false } as const;

export const remoteRepositories: Repositories = {
  auth: remoteAuthRepository,
  couple: remoteCoupleRepository,
  chat: remoteChatRepository,
  mood: remoteMoodRepository,
  notification: remoteNotificationRepository,
  profile: remoteProfileRepository,
  // TODO: 서버 데이트 API(Alcong-server #24~#35)가 나오면 서버 구현으로 교체. 그 전에는 목업을 그대로 씀
  date: mockDateRepository,
  // TODO: 서버 수첩 API(Alcong-server #33, #34)가 나오면 서버 구현으로 교체. 그 전에는 목업을 그대로 씀
  notebook: mockNotebookRepository,
};
