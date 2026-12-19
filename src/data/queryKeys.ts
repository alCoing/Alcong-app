/**
 * react-query 키. 앞부분이 같은 키는 한 번에 무효화됩니다 (예: `['messages']`).
 */
export const queryKeys = {
  session: ['session'] as const,
  me: ['me'] as const,
  couple: ['couple'] as const,
  invite: ['invite'] as const,
  messages: ['messages'] as const,
  mood: ['mood'] as const,
  notifications: ['notifications'] as const,
  notificationSettings: ['notificationSettings'] as const,
};
