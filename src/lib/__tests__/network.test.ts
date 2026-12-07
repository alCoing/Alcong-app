import { act, renderHook } from '@testing-library/react-native';

import { isConnected, setSimulatedOffline, useIsOffline, useNetworkStore } from '@/lib/network';

describe('isConnected', () => {
  it('연결이 없거나 인터넷에 닿지 않으면 오프라인', () => {
    expect(isConnected({ isConnected: false, isInternetReachable: false })).toBe(false);
    expect(isConnected({ isConnected: true, isInternetReachable: false })).toBe(false);
  });

  it('모르는 값은 온라인으로 본다', () => {
    expect(isConnected({ isConnected: true, isInternetReachable: true })).toBe(true);
    expect(isConnected({ isConnected: true })).toBe(true);
    expect(isConnected({})).toBe(true);
  });
});

describe('useIsOffline', () => {
  afterEach(() => {
    useNetworkStore.setState({ connected: true, simulatedOffline: false });
  });

  it('기기 연결이 끊기거나 오프라인 흉내를 켜면 true', async () => {
    const { result } = await renderHook(() => useIsOffline());
    expect(result.current).toBe(false);

    await act(async () => setSimulatedOffline(true));
    expect(result.current).toBe(true);

    await act(async () => {
      setSimulatedOffline(false);
      useNetworkStore.setState({ connected: false });
    });
    expect(result.current).toBe(true);
  });
});
