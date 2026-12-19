import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { now } from '@/lib/clock';

import type { GuideKey } from './messages';
import { recordDismissed, recordShown, type GuideState } from './visibility';

type Store = {
  guides: GuideState;
  /** 저장된 기록을 다 읽었는가 (읽기 전에 "처음"이라고 판단하지 않으려고) */
  hydrated: boolean;
  markShown: (key: GuideKey) => void;
  /** "다시 보지 않기" */
  dismiss: (key: GuideKey) => void;
  reset: () => void;
};

/** 안내 노출 기록 (기기에 저장). 계정과 상관없는 기기 설정이라 로그아웃해도 지우지 않는다 */
export const useGuideStore = create<Store>()(
  persist(
    (set) => ({
      guides: {},
      hydrated: false,
      markShown: (key) => set((s) => ({ guides: recordShown(s.guides, key, now()) })),
      dismiss: (key) => set((s) => ({ guides: recordDismissed(s.guides, key) })),
      reset: () => set({ guides: {} }),
    }),
    {
      name: 'alcong.mascotGuides',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ guides: s.guides }),
      // 읽기에 실패해도 앱은 기록 없이 계속 동작해야 한다
      onRehydrateStorage: () => () => useGuideStore.setState({ hydrated: true }),
    },
  ),
);
