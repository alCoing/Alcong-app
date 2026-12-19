import type { Repositories } from '@/data/repositories';

import { mockAuthRepository } from './auth.repository';
import { mockChatRepository } from './chat.repository';
import { mockCoupleRepository } from './couple.repository';
import { mockDateRepository } from './date.repository';
import { mockMoodRepository } from './mood.repository';
import { mockNotebookRepository } from './notebook.repository';
import { mockNotificationRepository } from './notification.repository';
import { mockProfileRepository } from './profile.repository';

export { mockRealtime } from './realtime';

export const mockRepositories: Repositories = {
  auth: mockAuthRepository,
  couple: mockCoupleRepository,
  chat: mockChatRepository,
  mood: mockMoodRepository,
  notification: mockNotificationRepository,
  profile: mockProfileRepository,
  date: mockDateRepository,
  notebook: mockNotebookRepository,
};
