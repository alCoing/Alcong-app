import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { now } from '@/lib/clock';

import { isValidPin, nextFailState, shouldLockOnReturn, type FailState } from './pin';

const KEY = 'alcong.appLock';

type Saved = { salt: string; hash: string };

type LockState = FailState & {
  /** 저장소를 읽기 전 */
  ready: boolean;
  enabled: boolean;
  locked: boolean;
};

export const useLockStore = create<LockState>(() => ({
  ready: false,
  enabled: false,
  locked: false,
  fails: 0,
  retryAt: null,
}));

let saved: Saved | null = null;

async function hash(pin: string, salt: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

/** 앱 시작 때 한 번. 잠금이 켜져 있으면 잠근 채로 시작 */
export async function loadLock() {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    saved = raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    saved = null;
  }
  useLockStore.setState({ ready: true, enabled: !!saved, locked: !!saved });
}

/** 새 PIN으로 잠금 켜기 (PIN 바꾸기도 같음) */
export async function enableLock(pin: string) {
  if (!isValidPin(pin)) throw new Error('invalid pin');
  const salt = Crypto.randomUUID();
  const next = { salt, hash: await hash(pin, salt) };
  await SecureStore.setItemAsync(KEY, JSON.stringify(next));
  saved = next;
  useLockStore.setState({ enabled: true, locked: false, fails: 0, retryAt: null });
}

export async function disableLock() {
  await SecureStore.deleteItemAsync(KEY);
  saved = null;
  useLockStore.setState({ enabled: false, locked: false, fails: 0, retryAt: null });
}

export type VerifyResult = { ok: true } | { ok: false; fails: number; retryAt: number | null };

/** PIN 확인. 맞으면 잠금을 풂 */
export async function verifyPin(pin: string): Promise<VerifyResult> {
  const state = useLockStore.getState();
  const ts = now();
  if (state.retryAt && ts < state.retryAt) return { ok: false, fails: 0, retryAt: state.retryAt };
  if (saved && (await hash(pin, saved.salt)) === saved.hash) {
    useLockStore.setState({ locked: false, fails: 0, retryAt: null });
    return { ok: true };
  }
  const next = nextFailState(state, ts);
  useLockStore.setState(next);
  return { ok: false, ...next };
}

let leftAt: number | null = null;

/** 백그라운드에 갔다가 돌아오면 잠금. 루트에서 한 번 부름. @returns 해제 함수 */
export function watchAppState() {
  const sub = AppState.addEventListener('change', (s) => {
    if (s === 'background') leftAt = now();
    if (s === 'active') {
      if (shouldLockOnReturn(useLockStore.getState().enabled, leftAt, now())) {
        useLockStore.setState({ locked: true });
      }
      leftAt = null;
    }
  });
  return () => sub.remove();
}
