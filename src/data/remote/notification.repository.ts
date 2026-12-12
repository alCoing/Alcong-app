import type { NotificationRepository } from '@/data/repositories';

import type { ApiNotificationPage, ApiNotificationPrefs, ApiUser } from './apiTypes';
import { api } from './http';
import { toApiPrefs, toNotif, toSettings } from './mappers';

const LIST_LIMIT = 100;

async function getSettings() {
  const [prefs, me] = await Promise.all([
    api.get<ApiNotificationPrefs>('/me/notification-prefs'),
    api.get<ApiUser>('/me'),
  ]);
  return toSettings(prefs, me.topicAlarmTime);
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
    if (patch.topicTime !== undefined) await api.patch('/me', { topicAlarmTime: patch.topicTime });
    return getSettings();
  },
};
