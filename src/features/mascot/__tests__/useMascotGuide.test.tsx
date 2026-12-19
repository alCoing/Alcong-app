import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useGuideStore } from '../store';
import { useMascotGuide } from '../useMascotGuide';

beforeEach(async () => {
  await useGuideStore.persist.rehydrate();
  useGuideStore.getState().reset();
});

describe('useMascotGuide', () => {
  it('처음엔 보이고, 닫은 뒤 같은 날 다시 열면 안 보인다 (daily)', async () => {
    const vars = { name: '민지', days: 10 };
    const first = await renderHook(() => useMascotGuide('home.greeting', vars));
    await waitFor(() => expect(first.result.current.visible).toBe(true));
    expect(first.result.current.text).toContain('민지');

    await act(async () => first.result.current.props.onClose());
    expect(first.result.current.visible).toBe(false);

    const second = await renderHook(() => useMascotGuide('home.greeting', vars));
    await waitFor(() => expect(useGuideStore.getState().hydrated).toBe(true));
    expect(second.result.current.visible).toBe(false);
  });

  it('enabled가 false인 동안에는 정하지 않고 기다린다', async () => {
    const { result, rerender } = await renderHook(
      ({ ready }: { ready: boolean }) => useMascotGuide('error.generic', {}, ready),
      { initialProps: { ready: false } },
    );
    await waitFor(() => expect(useGuideStore.getState().hydrated).toBe(true));
    expect(result.current.visible).toBe(false);
    await rerender({ ready: true });
    await waitFor(() => expect(result.current.visible).toBe(true));
  });

  it('다시 보지 않기를 누르면 이후로 안 보인다', async () => {
    const first = await renderHook(() => useMascotGuide('error.generic'));
    await waitFor(() => expect(first.result.current.visible).toBe(true));
    // error.generic은 dismissible이 아니라서 링크는 없지만 store 기록 자체는 동작해야 한다
    await act(async () => useGuideStore.getState().dismiss('error.generic'));
    const second = await renderHook(() => useMascotGuide('error.generic'));
    expect(second.result.current.visible).toBe(false);
  });
});
