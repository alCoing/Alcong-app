import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

/**
 * react-query 설정. 앱이 다시 앞으로 오면 오래된 데이터를 다시 불러옵니다.
 * 서버 연동 뒤에는 onlineManager에 네트워크 상태를 연결합니다 (expo-network).
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        retry: 1,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

let focusSetUp = false;

/** 앱 포그라운드 전환을 react-query 포커스로 연결 (한 번만) */
export function setupQueryFocus() {
  if (focusSetUp || Platform.OS === 'web') return;
  focusSetUp = true;
  focusManager.setEventListener((handleFocus) => {
    const sub = AppState.addEventListener('change', (state) => handleFocus(state === 'active'));
    return () => sub.remove();
  });
}
