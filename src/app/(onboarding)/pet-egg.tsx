import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Doodle } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { OnboardingLayout } from '@/features/auth/components/OnboardingLayout';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { useHatchPet } from '@/features/pet/hooks/usePet';
import { spacing } from '@/theme';

/** 깨우기 연출 시간. 그동안 알을 다시 누르면 바로 깨어남 */
const CRACK_MS = 1200;

/**
 * 펫 받기 - 알 (Figma 136:185).
 * 알이 천천히 흔들리다가, "알 깨우기"나 알을 누르면 빠르게 흔들린 뒤 부화합니다.
 * 부화하면 이름 짓기 화면으로 넘어가고, 거기서 어떤 콩인지 보여 줍니다.
 */
/** 알 도착 손그림의 Figma 폭. 좁은 화면에서는 내용 폭에 맞춰 줄임 */
const EGG_WIDTH = 362;

export default function PetEggScreen() {
  const { width: screenW } = useWindowDimensions();
  const partner = useCouple().data?.partner.name ?? '';
  const hatch = useHatchPet();
  const [cracking, setCracking] = useState(false);
  const tilt = useSharedValue(0);

  useEffect(() => {
    const swing = (deg: number, ms: number) =>
      withRepeat(
        withSequence(
          withTiming(-deg, { duration: ms, easing: Easing.inOut(Easing.quad) }),
          withTiming(deg, { duration: ms, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      );
    tilt.value = cracking ? swing(6, 70) : swing(2, 900);
    return () => cancelAnimation(tilt);
  }, [cracking, tilt]);

  useEffect(() => {
    if (!cracking) return;
    const id = setTimeout(() => hatch.mutate(), CRACK_MS);
    return () => clearTimeout(id);
    // hatch 객체는 렌더마다 바뀌므로 연출 시작 때만 예약
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cracking]);

  const wake = () => {
    if (hatch.isPending) return;
    if (cracking) hatch.mutate();
    else setCracking(true);
  };

  const eggStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.value}deg` }] }));

  return (
    <OnboardingLayout
      step={2}
      title="둘에게 알이 도착했어요"
      subtitle={`${partner}님과 같은 펫을 함께 키워요. 어떤 콩이 나올지는 깨어나 봐야 알아요`}
      subtitleSize="body"
      footer={
        <Button
          label={cracking ? '깨어나는 중…' : '알 깨우기'}
          loading={hatch.isPending}
          onPress={wake}
        />
      }>
      <View style={styles.center}>
        <Pressable
          onPress={wake}
          accessibilityRole="button"
          accessibilityLabel="알 두드리기"
          accessibilityHint="알을 깨워요">
          <Animated.View style={eggStyle}>
            <Doodle name="eggArrived" width={Math.min(EGG_WIDTH, screenW - spacing.screen * 2)} />
          </Animated.View>
        </Pressable>
        <AppText variant="input" color="inkTertiary" align="center">
          {cracking ? '톡톡… 금이 가고 있어요!' : '톡톡, 두드리면 깨어날 것 같아요'}
        </AppText>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xxxl,
  },
});
