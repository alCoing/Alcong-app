import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { now } from '@/lib/clock';

type Store = {
  /** 위치정보 이용약관에 동의한 시각. 동의 전이면 null */
  termsAgreedAt: number | null;
  /** "그래도 사용 중에만 기록하기"를 골랐는지. 골랐으면 다음 데이트부터 안내를 건너뛴다 */
  foregroundOnlyChosen: boolean;
  hydrated: boolean;
  agreeTerms: () => void;
  chooseForegroundOnly: () => void;
};

/**
 * 위치 권한 흐름의 기기 저장 상태.
 * 동의 시각은 지금은 기기에만 저장한다. 서버 프로필에 동의 기록이 생기면 `agreeTerms`에서 함께 보낸다 (TODO).
 */
export const useLocationConsentStore = create<Store>()(
  persist(
    (set) => ({
      termsAgreedAt: null,
      foregroundOnlyChosen: false,
      hydrated: false,
      agreeTerms: () => set({ termsAgreedAt: now() }),
      chooseForegroundOnly: () => set({ foregroundOnlyChosen: true }),
    }),
    {
      name: 'alcong.locationConsent',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        termsAgreedAt: s.termsAgreedAt,
        foregroundOnlyChosen: s.foregroundOnlyChosen,
      }),
      onRehydrateStorage: () => () => useLocationConsentStore.setState({ hydrated: true }),
    },
  ),
);
