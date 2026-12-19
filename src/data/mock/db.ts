/**
 * 목업 저장소: 서버 DB 대신 쓰는 AsyncStorage 기반 저장소.
 * 메모리에 한 벌을 두고, 바꿀 때마다 AsyncStorage에 통째로 저장합니다.
 * 이 모양은 목업 전용이고, 화면은 Repository가 돌려주는 도메인 타입만 봅니다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { setClockOffset } from '@/lib/clock';
import type {
  DateKey,
  Invite,
  Message,
  MoodId,
  Notif,
  NotificationSettings,
  Partner,
  Timestamp,
  User,
  Who,
} from '@/types';

import { MockServerError } from './guards';

const STORAGE_KEY = 'alcong.mock.db';
/** 저장 모양이 바뀌면 올립니다 (옛 목업 데이터는 버리고 새로 시작) */
const VERSION = 2;

/** 목업 응답 지연 (네트워크 흉내). 테스트에서는 0 */
const LATENCY_MS = process.env.NODE_ENV === 'test' ? 0 : 120;

export interface MockCouple {
  id: string;
  connectedAt: Timestamp;
  startedAt: DateKey | null;
  partnerNickname: string | null;
  photo: string | null;
  setupDone: boolean;
}

export interface MockDb {
  version: number;
  /** 개발자 패널로 앞당긴 시간 */
  clockOffset: number;
  /** 로그인한 나. 로그아웃하면 null (커플 데이터는 남음) */
  user: User | null;
  /** 가짜 상대 */
  partner: Partner;
  invite: Invite | null;
  codeFails: number;
  codeLockUntil: Timestamp;
  couple: MockCouple | null;
  messages: Message[];
  moods: Record<DateKey, Partial<Record<Who, MoodId>>>;
  notifications: Notif[];
  settings: NotificationSettings;
  /** 같은 알림을 두 번 보내지 않으려는 기록 */
  flags: {
    anniversaryNotified: DateKey[];
  };
}

export const MOCK_PARTNER: Partner = { id: 'partner', name: '준호', photo: null };

export function emptyDb(): MockDb {
  return {
    version: VERSION,
    clockOffset: 0,
    user: null,
    partner: { ...MOCK_PARTNER },
    invite: null,
    codeFails: 0,
    codeLockUntil: 0,
    couple: null,
    messages: [],
    moods: {},
    notifications: [],
    settings: {
      enabled: {
        chat: true,
        anniversary: true,
        couple: true,
        dateStart: true,
        dateSummary: true,
        notebook: true,
      },
    },
    flags: {
      anniversaryNotified: [],
    },
  };
}

let db: MockDb | null = null;
let loading: Promise<MockDb> | null = null;
let saving: Promise<void> = Promise.resolve();

async function load(): Promise<MockDb> {
  if (db) return db;
  loading ??= (async () => {
    let loaded: MockDb | null = null;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as MockDb) : null;
      // 모양이 바뀐 옛 데이터는 버리고 새로 시작 (목업이라 마이그레이션하지 않음)
      if (parsed?.version === VERSION) loaded = parsed;
    } catch (e) {
      console.warn('[mock] 저장된 목업 데이터를 읽지 못해 새로 시작해요', e);
    }
    db = loaded ?? emptyDb();
    setClockOffset(db.clockOffset);
    return db;
  })();
  return loading;
}

function persist(): Promise<void> {
  const snapshot = JSON.stringify(db);
  saving = saving
    .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
    .catch((e) => console.warn('[mock] 목업 데이터를 저장하지 못했어요', e));
  return saving;
}

function delay() {
  return LATENCY_MS > 0 ? new Promise((r) => setTimeout(r, LATENCY_MS)) : Promise.resolve();
}

/** 돌려주는 값이 저장소 안 객체를 가리키지 않도록 복사 (react-query 캐시 보호) */
function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

let failReads = false;

/** 개발자 패널: 읽기를 실패시켜 오류 화면을 확인 (메모리에만 둠) */
export function setFailReads(value: boolean) {
  failReads = value;
}

export function isFailingReads() {
  return failReads;
}

/** 읽기 */
export async function readDb<R>(fn: (db: MockDb) => R): Promise<R> {
  const d = await load();
  await delay();
  if (failReads) throw new MockServerError('network', '서버에 연결하지 못했어요');
  return clone(fn(d));
}

/** 바꾸고 저장 */
export async function mutateDb<R>(fn: (db: MockDb) => R): Promise<R> {
  const d = await load();
  await delay();
  const result = fn(d);
  await persist();
  return clone(result);
}

/** 지연 없이 바로 바꾸기 (가짜 상대, 개발자 패널용) */
export async function mutateDbNow<R>(fn: (db: MockDb) => R): Promise<R> {
  const d = await load();
  const result = fn(d);
  await persist();
  return clone(result);
}

/** 저장소 전체 바꾸기 (샘플 데이터, 초기화) */
export async function replaceDb(next: MockDb): Promise<void> {
  await load();
  db = next;
  setClockOffset(next.clockOffset);
  await persist();
}

/** 테스트용: 메모리와 저장된 값을 모두 비움 */
export async function resetDbForTest(): Promise<void> {
  await saving;
  db = null;
  loading = null;
  setClockOffset(0);
  await AsyncStorage.removeItem(STORAGE_KEY);
}
