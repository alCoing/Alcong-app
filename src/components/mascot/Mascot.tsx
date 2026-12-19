import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { MASCOT_IMAGES, MASCOT_LABELS, type MascotPose } from '@/components/mascot/assets';
import { MascotDecoration } from '@/components/mascot/decorations';

export type MascotProps = {
  pose?: MascotPose;
  /** 한 변 길이 (기본 96) */
  size?: number;
  /** 움직임 끄기 (시스템의 "동작 줄이기"를 켜도 꺼진다) */
  still?: boolean;
  /** 스크린 리더 설명. 비우면 포즈별 기본 설명 */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const ease = Easing.inOut(Easing.quad);

/**
 * 앱을 안내하는 마스코트 알콩이.
 * 포즈마다 가벼운 움직임(숨쉬기, 통통, 갸웃)과 장식(말풍선 부호, 반짝이, 땀방울, zzz)으로 표정을 낸다.
 * 이미지는 `assets.ts`에서만 가져온다.
 */
export function Mascot({
  pose = 'hello',
  size = 96,
  still = false,
  accessibilityLabel,
  style,
}: MascotProps) {
  const reduceMotion = useReducedMotion();
  const animate = !still && !reduceMotion;

  const y = useSharedValue(0);
  const scaleY = useSharedValue(1);
  const rotate = useSharedValue(0);
  const x = useSharedValue(0);
  const decoOpacity = useSharedValue(1);

  useEffect(() => {
    const reset = () => {
      for (const v of [y, scaleY, rotate, x, decoOpacity]) cancelAnimation(v);
      y.value = 0;
      scaleY.value = 1;
      rotate.value = 0;
      x.value = 0;
      decoOpacity.value = 1;
    };
    reset();
    if (!animate) return reset;

    const loop = (a: number, b: number, ms: number) =>
      withRepeat(
        withSequence(
          withTiming(a, { duration: ms, easing: ease }),
          withTiming(b, { duration: ms, easing: ease }),
        ),
        -1,
      );

    switch (pose) {
      case 'hello':
        // 살짝 위아래 + 갸우뚱 인사
        y.value = loop(0, -size * 0.03, 900);
        rotate.value = loop(-4, 4, 700);
        break;
      case 'cheer':
        // 통통 튀기
        y.value = withRepeat(
          withSequence(
            withTiming(-size * 0.1, { duration: 280, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 280, easing: Easing.in(Easing.quad) }),
            withDelay(160, withTiming(0, { duration: 1 })),
          ),
          -1,
        );
        break;
      case 'think':
        // 천천히 갸웃
        rotate.value = loop(-7, 5, 1400);
        break;
      case 'sleep':
        // 느린 숨쉬기 + 기울어짐
        scaleY.value = loop(1, 1.04, 1800);
        rotate.value = 6;
        decoOpacity.value = loop(0.35, 1, 1200);
        break;
      case 'worry':
        // 작게 떠는 느낌
        x.value = withRepeat(
          withSequence(
            withTiming(-size * 0.015, { duration: 70 }),
            withTiming(size * 0.015, { duration: 70 }),
            withTiming(0, { duration: 70 }),
            withDelay(900, withTiming(0, { duration: 1 })),
          ),
          -1,
        );
        break;
      case 'celebrate':
        y.value = withRepeat(
          withSequence(
            withTiming(-size * 0.14, { duration: 240, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) }),
          ),
          -1,
        );
        rotate.value = loop(-6, 6, 480);
        decoOpacity.value = loop(0.4, 1, 360);
        break;
    }
    return reset;
  }, [pose, size, animate, y, scaleY, rotate, x, decoOpacity]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${rotate.value}deg` },
      { scaleY: scaleY.value },
    ],
  }));
  const decoStyle = useAnimatedStyle(() => ({ opacity: decoOpacity.value }));

  const body = size * 0.88;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? MASCOT_LABELS[pose]}
      style={[{ width: size, height: size }, style]}>
      <Animated.View style={[styles.body, { width: body, height: body }, bodyStyle]}>
        <Image
          source={MASCOT_IMAGES[pose]}
          contentFit="contain"
          style={StyleSheet.absoluteFill}
          accessible={false}
        />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, decoStyle]} pointerEvents="none">
        <MascotDecoration pose={pose} size={size} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** 아래쪽에 붙이고 위쪽·옆을 장식 자리로 비운다 */
  body: { position: 'absolute', bottom: 0, alignSelf: 'center', transformOrigin: 'bottom' },
});
