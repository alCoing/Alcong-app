import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import type { Pet } from '@/types';

import { PET_IMAGES } from '../display';

type Props = {
  pet: Pick<Pet, 'species' | 'hatched' | 'name'>;
  width: number;
  height: number;
  /** 값이 바뀔 때마다 통통 뜀 (밥 주기, 쓰다듬기 반응) */
  bounceKey?: number;
  style?: StyleProp<ViewStyle>;
};

/** 숨 쉬듯 살짝 커졌다 작아지고, 돌봐 주면 통통 뛰는 펫 */
export function PetFigure({ pet, width, height, bounceKey = 0, style }: Props) {
  const reduceMotion = useReducedMotion();
  const breath = useSharedValue(1);
  const jump = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    breath.set(
      withRepeat(
        withTiming(1.035, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      ),
    );
  }, [breath, reduceMotion]);

  useEffect(() => {
    if (bounceKey === 0 || reduceMotion) return;
    jump.set(
      withSequence(
        withTiming(-height * 0.14, { duration: 160, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 6, stiffness: 220 }),
      ),
    );
  }, [bounceKey, height, jump, reduceMotion]);

  const animated = useAnimatedStyle(() => ({
    transform: [
      { translateY: jump.get() },
      // 발이 바닥에 붙어 있도록 아래를 기준으로 키움
      { translateY: (height * (1 - breath.get())) / 2 },
      { scaleY: breath.get() },
      { scaleX: 1 - (breath.get() - 1) * 0.6 },
    ],
  }));

  const source = pet.species ? PET_IMAGES[pet.species] : null;

  return (
    <View
      style={[{ width, height }, styles.wrap, style]}
      accessibilityRole="image"
      accessibilityLabel={pet.name ? `펫 ${pet.name}` : '펫'}>
      {pet.hatched && source ? (
        <Animated.View style={[StyleSheet.absoluteFill, animated]}>
          <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
      ) : (
        <AppText variant="display" accessibilityElementsHidden>
          🥚
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
