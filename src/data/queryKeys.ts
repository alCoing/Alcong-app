import type { DateKey, Who } from '@/types';

/**
 * react-query 키. 앞부분이 같은 키는 한 번에 무효화됩니다 (예: `['pet']` → 펫 관련 전부).
 */
export const queryKeys = {
  session: ['session'] as const,
  me: ['me'] as const,
  couple: ['couple'] as const,
  invite: ['invite'] as const,
  pet: ['pet'] as const,
  petExpToday: ['pet', 'expToday'] as const,
  petRoomItems: ['pet', 'roomItems'] as const,
  topic: ['topic'] as const,
  topicToday: ['topic', 'today'] as const,
  topicMonth: (yyyyMM: string) => ['topic', 'month', yyyyMM] as const,
  topicByDate: (date: DateKey) => ['topic', 'date', date] as const,
  drawings: ['drawings'] as const,
  drawingList: (author: Who | 'all') => ['drawings', author] as const,
  strokes: (canvasId: string) => ['strokes', canvasId] as const,
  messages: ['messages'] as const,
  mood: ['mood'] as const,
  notifications: ['notifications'] as const,
  notificationSettings: ['notificationSettings'] as const,
};
