import type { Repositories } from '@/data/repositories';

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
};
