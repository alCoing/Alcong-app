/**
 * 데이트 기록 목업 저장소. 계정·커플 목업 DB(`db.ts`)와 따로 둡니다.
 * `EXPO_PUBLIC_DATA_SOURCE=remote`에서도 서버 데이트 API가 나오기 전까지 이 구현을 쓰는데,
 * 그때는 로그인·커플이 목업 DB에 없으니 여기서는 커플 여부를 따지지 않습니다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isFailingReads } from '@/data/mock/db';
import { MockServerError } from '@/data/mock/guards';
import type { DateDetail } from '@/types';

const STORAGE_KEY = 'alcong.mock.dates';
const VERSION = 1;
const LATENCY_MS = process.env.NODE_ENV === 'test' ? 0 : 120;

/** 저장하는 한 건 = 서버의 세션 + 그 아래 경로·머문 곳·사진 */
export type DateRecord = DateDetail;

export interface DateDb {
  version: number;
  records: DateRecord[];
}

let state: DateDb | null = null;
let loading: Promise<DateDb> | null = null;
let saving: Promise<void> = Promise.resolve();

async function load(): Promise<DateDb> {
  if (state) return state;
  loading ??= (async () => {
    let loaded: DateDb | null = null;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as DateDb) : null;
      if (parsed?.version === VERSION) loaded = parsed;
    } catch (e) {
      console.warn('[mock] 저장된 데이트 기록을 읽지 못해 새로 시작해요', e);
    }
    state = loaded ?? { version: VERSION, records: [] };
    return state;
  })();
  return loading;
}

function persist(): Promise<void> {
  const snapshot = JSON.stringify(state);
  saving = saving
    .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
    .catch((e) => console.warn('[mock] 데이트 기록을 저장하지 못했어요', e));
  return saving;
}

const delay = () =>
  LATENCY_MS > 0 ? new Promise((r) => setTimeout(r, LATENCY_MS)) : Promise.resolve();

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

export async function readDates<R>(fn: (db: DateDb) => R): Promise<R> {
  const d = await load();
  await delay();
  if (isFailingReads()) throw new MockServerError('network', '서버에 연결하지 못했어요');
  return clone(fn(d));
}

export async function mutateDates<R>(fn: (db: DateDb) => R): Promise<R> {
  const d = await load();
  await delay();
  const result = fn(d);
  await persist();
  return clone(result);
}

/** 지연·실패 흉내 없이 읽기 (다른 목업 저장소가 데이트 기록을 참고할 때) */
export async function peekDates<R>(fn: (db: DateDb) => R): Promise<R> {
  return clone(fn(await load()));
}

/** 지연 없이 바꾸기 (가짜 상대, 개발자 패널용) */
export async function mutateDatesNow<R>(fn: (db: DateDb) => R): Promise<R> {
  const d = await load();
  const result = fn(d);
  await persist();
  return clone(result);
}

/** 통째로 바꾸기 (샘플 데이터, 초기화) */
export async function replaceDateRecords(records: DateRecord[]): Promise<void> {
  await load();
  state = { version: VERSION, records };
  await persist();
}

/** 테스트용: 메모리와 저장된 값을 모두 비움 */
export async function resetDateDbForTest(): Promise<void> {
  await saving;
  state = null;
  loading = null;
  await AsyncStorage.removeItem(STORAGE_KEY);
}
