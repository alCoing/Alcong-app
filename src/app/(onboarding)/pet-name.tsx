import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { SpeechBubble } from '@/components/ui/SpeechBubble';
import { TextField } from '@/components/ui/TextField';
import { PET_SPECIES } from '@/constants/pets';
import { OnboardingLayout } from '@/features/auth/components/OnboardingLayout';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { useNamePet, usePet } from '@/features/pet/hooks/usePet';
import { spacing } from '@/theme';

/** 펫 이름 최대 글자 수 (Figma 136:264 "0/8") */
const NAME_MAX = 8;
/** 캐릭터 그림 높이 (Figma 136:260: 160×154) */
const CHARACTER_HEIGHT = 154;

/**
 * 펫 받기 - 이름 짓기 (Figma 136:242).
 * 부화한 펫 종류를 보여 주고, 한 명이 이름을 정하면 함께 키우기 시작합니다.
 * 상대가 먼저 정하면 단계가 바뀌어 바로 홈으로 넘어갑니다.
 */
export default function PetNameScreen() {
  const partner = useCouple().data?.partner.name ?? '';
  const pet = usePet().data;
  const namePet = useNamePet();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const species = PET_SPECIES[pet?.species ?? 'alcong'];

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    namePet.mutate(trimmed, {
      onError: (e) => setError(e instanceof Error ? e.message : '저장하지 못했어요'),
    });
  };

  return (
    <OnboardingLayout
      step={2}
      title={`${species.label}의 이름을 지어 주세요`}
      subtitle={`한 명이 정하면 ${partner}님에게도 반영돼요.`}
      subtitleSize="body"
      footer={
        <Button
          label="함께 키우기 시작"
          disabled={!name.trim()}
          loading={namePet.isPending}
          onPress={submit}
        />
      }>
      <View style={styles.character}>
        <SpeechBubble text="나 이름 뭐야?" />
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <Image
            source={species.image}
            style={{ width: CHARACTER_HEIGHT * species.ratio, height: CHARACTER_HEIGHT }}
            contentFit="contain"
            accessibilityLabel={species.label}
          />
        </Animated.View>
      </View>
      <TextField
        label="이름"
        placeholder="예: 콩떡"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        maxLength={NAME_MAX}
        error={error}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  character: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginVertical: spacing.xxl,
  },
});
