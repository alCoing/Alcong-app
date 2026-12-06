import type { PetRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import { dateKey } from '@/lib/date';
import type { CareResult } from '@/types';

import { mutateDb, readDb, type MockDb } from './db';
import { hasCouple, MockServerError, requireCouple } from './guards';
import {
  careToday,
  currentHunger,
  DAILY_EXP_CAP,
  EXP,
  FEED_AMOUNT,
  FEED_LIMIT,
  gainExp,
  PAT_AMOUNT,
  PAT_LIMIT,
  roomItemsOf,
  SPECIES,
  toPet,
} from './rules';

/** 펫 이름 최대 글자 수 */
const NAME_MAX = 8;

function care(db: MockDb, kind: 'feed' | 'pat'): CareResult {
  requireCouple(db);
  const pet = db.pet;
  if (!pet.hatched) return { ok: false, error: 'notHatched' };
  const t = now();
  const c = careToday(pet, t);
  if (kind === 'feed' ? c.feed >= FEED_LIMIT : c.pat >= PAT_LIMIT) {
    return { ok: false, error: 'limit' };
  }
  const hunger = currentHunger(pet, t);
  if (kind === 'feed') {
    pet.hunger = Math.max(0, hunger - FEED_AMOUNT);
    pet.care = { ...c, feed: c.feed + 1 };
  } else {
    pet.hunger = hunger;
    pet.affection = Math.min(100, pet.affection + PAT_AMOUNT);
    pet.care = { ...c, pat: c.pat + 1 };
  }
  pet.lastUpdated = t;
  gainExp(db, EXP.care, 'me', t);
  return { ok: true, pet: toPet(pet, t) };
}

export const mockPetRepository: PetRepository = {
  getPet: () => readDb((db) => (hasCouple(db) ? toPet(db.pet) : null)),

  hatch: () =>
    mutateDb((db) => {
      requireCouple(db);
      if (!db.pet.hatched) {
        db.pet.hatched = true;
        db.pet.species = SPECIES[Math.floor(Math.random() * SPECIES.length)];
        db.pet.hunger = currentHunger(db.pet);
        db.pet.lastUpdated = now();
      }
      return toPet(db.pet);
    }),

  name: (name) =>
    mutateDb((db) => {
      requireCouple(db);
      const trimmed = name.trim().slice(0, NAME_MAX);
      if (!db.pet.hatched) throw new MockServerError('conflict', '아직 알이에요');
      if (!trimmed) throw new MockServerError('conflict', '이름을 입력해 주세요');
      db.pet.name = trimmed;
      return toPet(db.pet);
    }),

  feed: () => mutateDb((db) => care(db, 'feed')),
  pat: () => mutateDb((db) => care(db, 'pat')),

  getExpToday: () =>
    readDb((db) => ({
      gained: db.exp.date === dateKey() ? db.exp.gained : 0,
      cap: DAILY_EXP_CAP,
    })),

  getRoomItems: () => readDb((db) => (hasCouple(db) ? roomItemsOf(db) : [])),

  toggleRoomItem: (id) =>
    mutateDb((db) => {
      requireCouple(db);
      const item = roomItemsOf(db).find((i) => i.id === id);
      if (!item) throw new MockServerError('notFound', '없는 가구예요');
      if (!item.unlocked) throw new MockServerError('conflict', '아직 얻지 못한 가구예요');
      db.roomItems = item.placed ? db.roomItems.filter((i) => i !== id) : [...db.roomItems, id];
      return roomItemsOf(db);
    }),
};
