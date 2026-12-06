import type { Repositories } from '@/data/repositories';

import { mockAuthRepository } from './auth.repository';
import { mockChatRepository } from './chat.repository';
import { mockCoupleRepository } from './couple.repository';
import { mockDrawingRepository } from './drawing.repository';
import { mockMoodRepository } from './mood.repository';
import { mockNotificationRepository } from './notification.repository';
import { mockPetRepository } from './pet.repository';
import { mockProfileRepository } from './profile.repository';
import { mockTopicRepository } from './topic.repository';

export { mockRealtime } from './realtime';

export const mockRepositories: Repositories = {
  auth: mockAuthRepository,
  couple: mockCoupleRepository,
  pet: mockPetRepository,
  topic: mockTopicRepository,
  drawing: mockDrawingRepository,
  chat: mockChatRepository,
  mood: mockMoodRepository,
  notification: mockNotificationRepository,
  profile: mockProfileRepository,
};
