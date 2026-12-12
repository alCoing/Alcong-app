import type { ProfileRepository } from '@/data/repositories';

import type { ApiCouple, ApiUser } from './apiTypes';
import { notSupported } from './errors';
import { api } from './http';
import { toCouple, toUser } from './mappers';
import { uploadImage } from './upload';

export const remoteProfileRepository: ProfileRepository = {
  async getMe() {
    return toUser(await api.get<ApiUser>('/me'));
  },

  async updateName(name) {
    return toUser(await api.patch<ApiUser>('/me', { name: name.trim() }));
  },

  async updatePhoto(uri) {
    // 서버에 사진을 지우는 방법이 없음
    if (uri === null) throw notSupported('프로필 사진 지우기');
    const { key } = await uploadImage(uri, 'PROFILE');
    return toUser(await api.patch<ApiUser>('/me', { profileImageKey: key }));
  },

  async updateCouplePhoto(uri) {
    if (uri === null) throw notSupported('우리 사진 지우기');
    const { key } = await uploadImage(uri, 'COUPLE_PHOTO');
    await api.patch('/couple', { photoKey: key });
    return toCouple(await api.get<ApiCouple>('/couple'));
  },
};
