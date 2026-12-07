import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { useIsOffline } from '@/lib/network';
import { colors, spacing } from '@/theme';

/**
 * 인터넷이 끊겼을 때 화면 맨 위에 띠로 알림 (Figma 없음).
 * 화면 조작을 막지 않도록 터치는 통과시킵니다.
 */
export function OfflineBanner() {
  const offline = useIsOffline();
  const insets = useSafeAreaInsets();
  if (!offline) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.bar, { paddingTop: insets.top + spacing.xxs }]}>
      <AppText variant="label" color="white" align="center">
        인터넷 연결이 끊겼어요. 연결되면 다시 불러올게요
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: spacing.xs,
    paddingHorizontal: spacing.screen,
    backgroundColor: colors.ink,
  },
});
