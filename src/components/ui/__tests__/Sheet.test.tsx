import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';

// Reanimated 4의 jest mock은 CSS 모듈 초기화에서 실패해서, 시트가 쓰는 것만 간단히 흉내 냄
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const sv = (v: unknown) => ({ value: v, get: () => v, set: () => {} });
  return {
    __esModule: true,
    default: { View },
    Easing: { out: (e: unknown) => e, in: (e: unknown) => e, cubic: () => 0 },
    useSharedValue: sv,
    useAnimatedStyle: (fn: () => object) => fn(),
    withTiming: (v: unknown) => v,
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    usePanGesture: () => ({}),
  };
});

describe('Sheet', () => {
  it('열려 있으면 제목과 내용을 보여 준다', async () => {
    await render(
      <Sheet open onClose={jest.fn()} title="오늘 기분은 어때요?">
        <AppText>내용</AppText>
      </Sheet>,
    );

    expect(screen.getByRole('header', { name: '오늘 기분은 어때요?' })).toBeOnTheScreen();
    expect(screen.getByText('내용')).toBeOnTheScreen();
  });

  it('닫혀 있으면 아무것도 그리지 않는다', async () => {
    await render(
      <Sheet open={false} onClose={jest.fn()} title="제목">
        <AppText>내용</AppText>
      </Sheet>,
    );

    expect(screen.queryByText('내용')).toBeNull();
  });

  it('✕를 누르면 onClose를 부른다', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet open onClose={onClose} title="제목">
        <AppText>내용</AppText>
      </Sheet>,
    );

    await fireEvent.press(screen.getByRole('button', { name: '닫기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('showClose가 false면 ✕를 그리지 않는다', async () => {
    await render(
      <Sheet open onClose={jest.fn()} title="제목" showClose={false}>
        <AppText>내용</AppText>
      </Sheet>,
    );

    expect(screen.queryByRole('button', { name: '닫기' })).toBeNull();
  });
});
