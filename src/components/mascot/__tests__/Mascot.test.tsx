import { render, screen } from '@testing-library/react-native';

import { MASCOT_IMAGES, MASCOT_LABELS, MASCOT_POSES } from '@/components/mascot/assets';
import { Mascot } from '@/components/mascot/Mascot';

// 공통 setup의 reanimated mock이 이 버전에서 초기화에 실패해서, 이 테스트에서는 직접 만든 가짜를 쓴다
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  const timing = (v: number) => v;
  return {
    __esModule: true,
    default: { View },
    Easing: { inOut: () => 0, out: () => 0, in: () => 0, quad: 0 },
    useSharedValue: (v: number) => ({ value: v }),
    useAnimatedStyle: (fn: () => object) => fn(),
    useReducedMotion: () => false,
    cancelAnimation: () => {},
    withTiming: timing,
    withDelay: (_: number, v: number) => v,
    withRepeat: timing,
    withSequence: (...vs: number[]) => vs[0],
  };
});

describe('Mascot', () => {
  it('모든 포즈에 이미지와 접근성 설명이 있다', () => {
    for (const pose of MASCOT_POSES) {
      expect(MASCOT_IMAGES[pose]).toBeTruthy();
      expect(MASCOT_LABELS[pose]).toBeTruthy();
    }
  });

  it('포즈별 기본 설명을 읽어 준다', async () => {
    await render(<Mascot pose="celebrate" />);
    expect(screen.getByLabelText('축하하는 알콩이')).toBeTruthy();
  });

  it('설명을 직접 줄 수 있고 크기를 따른다', async () => {
    await render(<Mascot pose="sleep" size={64} accessibilityLabel="쉬는 중" />);
    expect(screen.getByLabelText('쉬는 중')).toHaveStyle({ width: 64, height: 64 });
  });

  it.each(MASCOT_POSES)('%s 포즈가 그려진다 (움직임 끔 포함)', async (pose) => {
    await render(<Mascot pose={pose} still />);
    expect(screen.getByRole('image')).toBeTruthy();
  });
});
