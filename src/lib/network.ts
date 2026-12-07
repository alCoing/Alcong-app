import { create } from 'zustand';

type NetworkState = {
  /** 기기가 인터넷에 연결돼 있음 (모르면 true) */
  connected: boolean;
  /** 개발자 패널의 "오프라인 흉내" */
  simulatedOffline: boolean;
};

export const useNetworkStore = create<NetworkState>(() => ({
  connected: true,
  simulatedOffline: false,
}));

/** 지금 오프라인인지 */
export function useIsOffline() {
  return useNetworkStore((s) => !s.connected || s.simulatedOffline);
}

export function setSimulatedOffline(value: boolean) {
  useNetworkStore.setState({ simulatedOffline: value });
}

/** 연결 상태 판단: 연결이 없거나, 연결은 됐지만 인터넷에 닿지 않으면 오프라인 */
export function isConnected(state: { isConnected?: boolean; isInternetReachable?: boolean }) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

let watching = false;

/**
 * 기기 연결 상태를 지켜봅니다 (앱 시작 때 한 번).
 * expo-network가 없는 예전 개발 빌드에서는 불러오기에 실패하므로 조용히 온라인으로 둡니다.
 */
export async function watchNetwork(onChange?: (connected: boolean) => void) {
  if (watching) return;
  watching = true;
  try {
    const Network = await import('expo-network');
    const apply = (state: { isConnected?: boolean; isInternetReachable?: boolean }) => {
      const connected = isConnected(state);
      useNetworkStore.setState({ connected });
      onChange?.(connected);
    };
    Network.addNetworkStateListener(apply);
    apply(await Network.getNetworkStateAsync());
  } catch {
    // 연결 상태를 알 수 없음 → 온라인으로 둠
  }
}
