import type { NotificationRepository } from '@/data/repositories';

import type { ApiNotificationPage, ApiNotificationPrefs } from './apiTypes';
import { api } from './http';
import { toApiPrefs, toNotif, toSettings } from './mappers';

const LIST_LIMIT = 100;

async function getSettings() {
  const prefs = await api.get<ApiNotificationPrefs>('/me/notification-prefs');
  return toSettings(prefs);
}

export const remoteNotificationRepository: NotificationRepository = {
  async list() {
    const res = await api.get<ApiNotificationPage>('/notifications', { limit: LIST_LIMIT });
    return res.items.map(toNotif);
  },

  async markAllRead() {
    await api.post('/notifications/read', {});
  },

  getSettings,

  async updateSettings(patch) {
    const prefs = patch.enabled ? toApiPrefs(patch.enabled) : {};
    if (Object.keys(prefs).length > 0) await api.patch('/me/notification-prefs', prefs);
    return getSettings();
  },
};
