/**
 * 백그라운드 태스크가 읽는 "지금 기록 중인 데이트". 태스크는 화면(React)이 없이 깨어날 수 있어서
 * 스토어 대신 AsyncStorage에 직접 둔다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { LocationFix } from './types';

const KEY = 'alcong.tracking';

export interface TrackingState {
  sessionId: string;
  /** 직전에 기록한 점 (샘플링 기준) */
  last: LocationFix | null;
}

export async function readTrackingState(): Promise<TrackingState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TrackingState) : null;
  } catch {
    return null;
  }
}

export async function writeTrackingState(state: TrackingState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export async function clearTrackingState() {
  await AsyncStorage.removeItem(KEY);
}
