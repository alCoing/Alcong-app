import type { NotificationRepository } from '@/data/repositories';

import { mutateDb, readDb } from './db';

export const mockNotificationRepository: NotificationRepository = {
  list: () => readDb((db) => (db.user ? db.notifications : [])),

  markAllRead: () =>
    mutateDb((db) => {
      db.notifications.forEach((n) => (n.read = true));
    }),

  getSettings: () => readDb((db) => db.settings),

  updateSettings: (patch) =>
    mutateDb((db) => {
      db.settings = {
        ...db.settings,
        ...patch,
        enabled: { ...db.settings.enabled, ...patch.enabled },
      };
      return db.settings;
    }),
};
