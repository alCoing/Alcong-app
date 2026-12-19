import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useNetworkStore } from '@/lib/network';

import { flushPoints } from '../location/uploader';

/** 안 보낸 점이 있는지 살피는 주기. 보내기 자체는 백오프·최소 간격을 따른다 */
const CHECK_EVERY_MS = 30_000;

/**
 * 큐에 남은 위치를 이어서 올린다. 루트에서 한 번만 쓴다 (`DateTracker`).
 * 앱을 켤 때, 인터넷이 다시 이어질 때, 앱이 앞으로 올 때, 주기적으로 시도한다.
 */
export function useDateUploads() {
  useEffect(() => {
    // 앱이 꺼진 사이 남은 점 (지난 데이트 것이면 서버가 거절해서 버려진다)
    void flushPoints({ force: true });

    const offNetwork = useNetworkStore.subscribe((s, prev) => {
      const online = s.connected && !s.simulatedOffline;
      const wasOnline = prev.connected && !prev.simulatedOffline;
      if (online && !wasOnline) void flushPoints({ force: true });
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void flushPoints();
    });
    const timer = setInterval(() => void flushPoints(), CHECK_EVERY_MS);

    return () => {
      offNetwork();
      appState.remove();
      clearInterval(timer);
    };
  }, []);
}
