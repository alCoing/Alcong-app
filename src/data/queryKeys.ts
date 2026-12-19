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
  dateActive: ['dates', 'active'] as const,
  /** 앞부분(['dates'])으로 날짜 데이터를 모두 무효화 */
  dates: ['dates'] as const,
  dateDetail: (id: string) => ['dates', 'detail', id] as const,
  dateMonth: (yyyyMM: string) => ['dates', 'month', yyyyMM] as const,
  /** 앞부분(['notebook'])으로 수첩 데이터를 모두 무효화 */
  notebook: ['notebook'] as const,
  notebookMonths: ['notebook', 'months'] as const,
  notebookMonth: (yyyyMM: string) => ['notebook', 'month', yyyyMM] as const,
  notebookPage: (id: string) => ['notebook', 'page', id] as const,
  dateRecent: (limit: number) => ['dates', 'recent', limit] as const,
};
