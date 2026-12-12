import type { PetRepository } from '@/data/repositories';
import type { CareResult, Pet } from '@/types';

import type { ApiPet, ApiRoom } from './apiTypes';
import { isApiError } from './errors';
import { api } from './http';
import { toCareError, toPet, toRoomItem } from './mappers';

/** 커플이 없으면 서버가 이 오류를 줌 → 펫 없음 */
async function fetchPet(): Promise<ApiPet | null> {
  try {
    return await api.get<ApiPet>('/pet');
  } catch (e) {
    if (isApiError(e, 'COUPLE_NOT_FOUND')) return null;
    throw e;
  }
}

async function care(path: '/pet/feed' | '/pet/pet'): Promise<CareResult> {
  try {
    return { ok: true, pet: toPet(await api.post<ApiPet>(path)) };
  } catch (e) {
    const error = isApiError(e) ? toCareError(e) : null;
    if (error) return { ok: false, error };
    throw e;
  }
}

async function roomItems() {
  try {
    return (await api.get<ApiRoom>('/pet/room')).items.map(toRoomItem);
  } catch (e) {
    if (isApiError(e, 'COUPLE_NOT_FOUND')) return [];
    throw e;
  }
}

export const remotePetRepository: PetRepository = {
  async getPet(): Promise<Pet | null> {
    const pet = await fetchPet();
    return pet ? toPet(pet) : null;
  },

  hatch: async () => toPet(await api.post<ApiPet>('/pet/hatch')),
  name: async (name) => toPet(await api.patch<ApiPet>('/pet', { name: name.trim() })),
  feed: () => care('/pet/feed'),
  pat: () => care('/pet/pet'),

  async getExpToday() {
    const pet = await fetchPet();
    return { gained: pet?.today.xpEarned ?? 0, cap: pet?.today.xpCap ?? 0 };
  },

  getRoomItems: roomItems,

  async toggleRoomItem(id) {
    const items = await roomItems();
    const item = items.find((i) => i.id === id);
    if (!item) throw new Error('없는 가구예요');
    await api.patch(`/pet/room/items/${encodeURIComponent(id)}`, { placed: !item.placed });
    return roomItems();
  },
};
