/**
 * 수첩 목업 저장소. 데이트 기록(`dateDb.ts`), 계정·커플 목업 DB(`db.ts`)와 따로 둡니다.
 * 서버 수첩 API(Alcong-server #33)가 나오기 전까지 `remote`에서도 이 구현을 씁니다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isFailingReads } from '@/data/mock/db';
import { MockServerError } from '@/data/mock/guards';
import type { NotebookPage } from '@/types';

const STORAGE_KEY = 'alcong.mock.notebook';
const VERSION = 1;
const LATENCY_MS = process.env.NODE_ENV === 'test' ? 0 : 120;

export interface NotebookDb {
  version: number;
  pages: NotebookPage[];
}

let state: NotebookDb | null = null;
let loading: Promise<NotebookDb> | null = null;
let saving: Promise<void> = Promise.resolve();

async function load(): Promise<NotebookDb> {
  if (state) return state;
  loading ??= (async () => {
    let loaded: NotebookDb | null = null;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as NotebookDb) : null;
      if (parsed?.version === VERSION) loaded = parsed;
    } catch (e) {
      console.warn('[mock] 저장된 수첩을 읽지 못해 새로 시작해요', e);
    }
    state = loaded ?? { version: VERSION, pages: [] };
    return state;
  })();
  return loading;
}

function persist(): Promise<void> {
  const snapshot = JSON.stringify(state);
  saving = saving
    .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
    .catch((e) => console.warn('[mock] 수첩을 저장하지 못했어요', e));
  return saving;
}

const delay = () =>
  LATENCY_MS > 0 ? new Promise((r) => setTimeout(r, LATENCY_MS)) : Promise.resolve();

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

export const notFound = () => new MockServerError('notFound', '수첩 페이지를 찾을 수 없어요');

export async function readNotebook<R>(fn: (db: NotebookDb) => R): Promise<R> {
  const d = await load();
  await delay();
  if (isFailingReads()) throw new MockServerError('network', '서버에 연결하지 못했어요');
  return clone(fn(d));
}

export async function mutateNotebook<R>(fn: (db: NotebookDb) => R): Promise<R> {
  const d = await load();
  await delay();
  const result = fn(d);
  await persist();
  return clone(result);
}

/** 지연 없이 바꾸기 (자동 초안, 가짜 상대, 개발자 패널용) */
export async function mutateNotebookNow<R>(fn: (db: NotebookDb) => R): Promise<R> {
  const d = await load();
  const result = fn(d);
  await persist();
  return clone(result);
}

/** 통째로 바꾸기 (샘플 데이터, 초기화) */
export async function replaceNotebookPages(pages: NotebookPage[]): Promise<void> {
  await load();
  state = { version: VERSION, pages };
  await persist();
}

/** 테스트용: 메모리와 저장된 값을 모두 비움 */
export async function resetNotebookDbForTest(): Promise<void> {
  await saving;
  state = null;
  loading = null;
  await AsyncStorage.removeItem(STORAGE_KEY);
}
