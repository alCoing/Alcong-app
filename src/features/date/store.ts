import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { TrackPoint } from '@/types';

type Store = {
  /** 이 기기에서 위치를 기록하는 데이트 id. 내가 시작했거나 상대 데이트에 합류하면 정해진다 */
  joinedId: string | null;
  join: (id: string) => void;
  leave: () => void;
  hydrated: boolean;
};

/**
 * 이 기기가 어느 데이트를 기록 중인지 (기기에 저장). 앱을 껐다 켜도 이어서 기록하려고 저장한다.
 * 상대가 시작한 데이트는 "합류하기"를 누르기 전까지 기록하지 않는다.
 */
export const useDateDeviceStore = create<Store>()(
  persist(
    (set) => ({
      joinedId: null,
      hydrated: false,
      join: (id) => set({ joinedId: id }),
      leave: () => set({ joinedId: null }),
    }),
    {
      name: 'alcong.dateDevice',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ joinedId: s.joinedId }),
      onRehydrateStorage: () => () => useDateDeviceStore.setState({ hydrated: true }),
    },
  ),
);

type LiveTrack = {
  sessionId: string | null;
  /** 진행 중 화면에 그릴 내 경로 */
  points: TrackPoint[];
  /** 위치를 받지 못하는 이유 (권한 없음 등). 없으면 null */
  error: string | null;
  /** 화면이 꺼져도 기록되는지 (항상 허용 권한). false면 앱을 켜 둔 동안만, 아직 모르면 null */
  background: boolean | null;
  start: (sessionId: string, initial?: TrackPoint[]) => void;
  add: (point: TrackPoint) => void;
  setStatus: (status: { error: string | null; background: boolean }) => void;
  clear: () => void;
};

/** 진행 중 데이트의 현재까지 경로 (메모리). 앱을 다시 켜면 저장된 포인트로 다시 채운다 */
export const useLiveTrack = create<LiveTrack>((set) => ({
  sessionId: null,
  points: [],
  error: null,
  background: null,
  start: (sessionId, initial = []) => set({ sessionId, points: initial, error: null }),
  add: (point) => set((s) => ({ points: [...s.points, point] })),
  setStatus: (status) => set(status),
  clear: () => set({ sessionId: null, points: [], error: null, background: null }),
}));
