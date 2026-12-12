import type { Repositories } from '@/data/repositories';

import { remoteAuthRepository } from './auth.repository';
import { remoteChatRepository } from './chat.repository';
import { remoteCoupleRepository } from './couple.repository';
import { remoteDrawingRepository } from './drawing.repository';
import { remoteMoodRepository } from './mood.repository';
import { remoteNotificationRepository } from './notification.repository';
import { remotePetRepository } from './pet.repository';
import { remoteProfileRepository } from './profile.repository';
import { remoteTopicRepository } from './topic.repository';

export { remoteRealtime } from './realtime';
export { onSessionExpired } from './http';

export const remoteRepositories: Repositories = {
  auth: remoteAuthRepository,
  couple: remoteCoupleRepository,
  pet: remotePetRepository,
  topic: remoteTopicRepository,
  drawing: remoteDrawingRepository,
  chat: remoteChatRepository,
  mood: remoteMoodRepository,
  notification: remoteNotificationRepository,
  profile: remoteProfileRepository,
};
