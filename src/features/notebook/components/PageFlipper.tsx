import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors } from '@/theme';

import { dragPosition, pageAngle, pageShade, snapTarget } from '../flip';

type Props = {
  /** 전체 쪽 수 (표지 포함) */
  count: number;
  /** 지금 보는 쪽 (0이 표지) */
  index: number;
  /** 넘김이 끝나 새 쪽에 멈췄을 때 */
  onIndexChange: (index: number) => void;
  width: number;
  height: number;
  renderPage: (index: number) => ReactNode;
};

const FLIP_MS = 320;
const PERSPECTIVE = 1600;

/**
 * 가로로 넘기는 수첩 페이저. 현재 쪽과 앞뒤 한 쪽만 그린다.
 * 위에 있는 쪽이 왼쪽 가장자리(책등)를 축으로 접히면서(`rotateY`) 아래 쪽이 드러나고,
 * 아래 쪽에는 그림자가 드리운다. 손가락으로 끌거나, `index`를 바꾸면 같은 움직임으로 넘어간다.
 * 3D 회전은 UI 스레드에서만 계산하고 JS는 넘김이 끝났을 때 한 번만 부른다.
 */
export function PageFlipper({ count, index, onIndexChange, width, height, renderPage }: Props) {
  const reduceMotion = useReducedMotion();
  const pos = useSharedValue(index);
  const start = useSharedValue(index);
  const settled = useSharedValue(index);
  const total = useSharedValue(count);
  const widthSv = useSharedValue(width);

  useEffect(() => {
    settled.set(index);
    total.set(count);
    widthSv.set(width);
  }, [index, count, width, settled, total, widthSv]);

  // 바깥(화살표 버튼, 달 이동)에서 쪽이 바뀌면 같은 움직임으로 넘긴다
  useEffect(() => {
    if (pos.get() === index) return;
    cancelAnimation(pos);
    if (reduceMotion || Math.abs(pos.get() - index) > 1.01) {
      pos.set(index);
    } else {
      pos.set(withTiming(index, { duration: FLIP_MS, easing: Easing.out(Easing.cubic) }));
    }
  }, [index, pos, reduceMotion]);

  const pan = usePanGesture({
    // 세로 스크롤·시트와 겹치지 않게 가로로 충분히 움직였을 때만 시작
    activeOffsetX: [-12, 12],
    failOffsetY: [-24, 24],
    // 눌렀을 뿐 가로로 끌지 않으면(탭, 세로 스크롤) 진행 중인 넘김 애니메이션을 건드리지 않는다
    onActivate: () => {
      'worklet';
      cancelAnimation(pos);
      start.set(pos.get());
    },
    onUpdate: (e) => {
      'worklet';
      pos.set(dragPosition(start.get(), e.translationX, widthSv.get(), settled.get(), total.get()));
    },
    onDeactivate: (e) => {
      'worklet';
      const target = snapTarget(pos.get(), e.velocityX, settled.get(), total.get());
      pos.set(
        withTiming(target, { duration: FLIP_MS, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished && target !== settled.get()) scheduleOnRN(onIndexChange, target);
        }),
      );
    },
  });

  const visible = [index - 1, index, index + 1].filter((i) => i >= 0 && i < count);

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height }} collapsable={false}>
        {visible.map((i) => (
          <FlipPage
            key={i}
            index={i}
            current={i === index}
            count={count}
            pos={pos}
            width={width}
            height={height}>
            {renderPage(i)}
          </FlipPage>
        ))}
      </View>
    </GestureDetector>
  );
}

function FlipPage({
  index,
  current,
  count,
  pos,
  width,
  height,
  children,
}: {
  index: number;
  /** 지금 보는 쪽만 터치를 받는다 (투명하게 넘어간 쪽이 위에서 터치를 막지 않게) */
  current: boolean;
  count: number;
  pos: ReturnType<typeof useSharedValue<number>>;
  width: number;
  height: number;
  children: ReactNode;
}) {
  const pageStyle = useAnimatedStyle(() => {
    const angle = pageAngle(pos.get(), index);
    return {
      opacity: angle >= 89.5 ? 0 : 1,
      transform: [{ perspective: PERSPECTIVE }, { rotateY: `${angle}deg` }],
    };
  });
  const shadeStyle = useAnimatedStyle(() => ({ opacity: pageShade(pos.get(), index) * 0.22 }));

  return (
    <Animated.View
      pointerEvents={current ? 'auto' : 'none'}
      style={[
        styles.page,
        { width, height, zIndex: count - index, transformOrigin: 'left center' },
        pageStyle,
      ]}>
      {children}
      <Animated.View pointerEvents="none" style={[styles.shade, shadeStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { position: 'absolute', left: 0, top: 0 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: colors.pageShade },
});
