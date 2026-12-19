import { useEffect } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { MascotPose } from '@/components/mascot/assets';
import { Mascot } from '@/components/mascot/Mascot';
import { SpeechBubble } from '@/components/ui/SpeechBubble';
import { TextLink } from '@/components/ui/TextLink';
import { spacing } from '@/theme';

type Props = {
  pose: MascotPose;
  text: string;
  /**
   * card: 화면 안에 놓는 안내 (말풍선 아래 마스코트).
   * toast: 화면 위에 떠서 몇 초 뒤 사라지는 안내. 부모가 `position: relative`인 전체 화면이어야 한다.
   */
  variant?: 'card' | 'toast';
  /** 닫기. 카드는 말풍선을 누르면, 토스트는 시간이 지나면 불린다 */
  onClose?: () => void;
  /** "다시 보지 않기" 링크. 없으면 링크를 숨긴다 */
  onNeverShowAgain?: () => void;
  /** 토스트가 떠 있는 시간 (기본 4초) */
  durationMs?: number;
  /** 토스트가 화면 아래에서 떨어진 거리 */
  bottomOffset?: number;
  style?: StyleProp<ViewStyle>;
};

/** 마스코트 + 말풍선 안내 */
export function MascotGuide({
  pose,
  text,
  variant = 'card',
  onClose,
  onNeverShowAgain,
  durationMs = 4000,
  bottomOffset = spacing.xl,
  style,
}: Props) {
  useEffect(() => {
    if (variant !== 'toast' || !onClose) return;
    const id = setTimeout(onClose, durationMs);
    return () => clearTimeout(id);
  }, [variant, onClose, durationMs]);

  const size = variant === 'toast' ? 64 : 88;

  return (
    <View
      style={[styles.base, variant === 'toast' && [styles.toast, { bottom: bottomOffset }], style]}
      pointerEvents={variant === 'toast' ? 'box-none' : 'auto'}>
      <Pressable
        onPress={onClose}
        disabled={!onClose}
        accessibilityRole="button"
        accessibilityLabel={text}
        accessibilityHint={onClose ? '누르면 닫혀요' : undefined}
        accessible={!!onClose}>
        <SpeechBubble text={text} />
      </Pressable>
      <Mascot pose={pose} size={size} />
      {onNeverShowAgain ? (
        <TextLink label="다시 보지 않기" variant="caption" onPress={onNeverShowAgain} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    gap: spacing.xxs,
  },
  toast: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
  },
});
