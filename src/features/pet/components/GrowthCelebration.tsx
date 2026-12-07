import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { josa } from '@/lib/text';
import { borderWidth, colors, spacing } from '@/theme';

import { PET_IMAGES } from '../display';
import { usePet } from '../hooks/usePet';

/**
 * 펫이 아기에서 어른으로 자라는 순간 한 번 띄우는 축하 창.
 * 탭 레이아웃에 하나만 둡니다 (화면마다 두면 여러 번 뜸).
 */
export function GrowthCelebration() {
  const { data: pet } = usePet();
  const prevStage = useRef(pet?.stage);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const prev = prevStage.current;
    prevStage.current = pet?.stage;
    if (prev === 'baby' && pet?.stage === 'adult') {
      setOpen(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [pet?.stage]);

  if (!pet?.species) return null;
  const name = pet.name ?? '펫';

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
          accessible={false}
          importantForAccessibility="no"
        />
        <Animated.View entering={ZoomIn.springify()} style={styles.card}>
          <AppText variant="dialogTitle" align="center" accessibilityRole="header">
            {`${josa(name, '이', '가')} 어른이 되었어요!`}
          </AppText>
          <Image source={PET_IMAGES[pet.species]} style={styles.pet} contentFit="contain" />
          <AppText color="inkSecondary" align="center">
            둘이 함께 돌봐 준 덕분이에요 ✿
          </AppText>
          <Button label="고마워!" size="dialog" onPress={() => setOpen(false)} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.dim,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  card: {
    width: '100%',
    maxWidth: 326,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: 'stretch',
  },
  pet: {
    width: 150,
    height: 180,
    alignSelf: 'center',
  },
});
