import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { spacing } from '@/theme';

type Props = {
  title: string;
  /** 뒤로 가기 표시 ("‹ 알림"). true면 router.back(), 함수면 그 함수 */
  back?: boolean | (() => void);
  /** 오른쪽 영역 (예: <Chip onPress>기록 ›</Chip>) */
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * 화면 제목 (Figma 131:31, 143:4: 32 ink, 왼쪽 20).
 * 뒤로 가기는 Figma처럼 "‹" 글자를 제목 앞에 붙이고, 왼쪽을 4 당깁니다 (137:337).
 * 안전 영역은 화면(SafeAreaView)이 처리합니다.
 */
export function ScreenHeader({ title, back, right, style }: Props) {
  const onBack = typeof back === 'function' ? back : () => router.back();

  return (
    <View style={[styles.row, back ? styles.withBack : null, style]}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`뒤로 가기, ${title}`}
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.title, pressed && styles.pressed]}>
          <AppText variant="pageTitle" numberOfLines={1}>
            ‹ {title}
          </AppText>
        </Pressable>
      ) : (
        <AppText
          variant="pageTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}>
          {title}
        </AppText>
      )}
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screen,
    gap: spacing.sm,
  },
  withBack: {
    paddingLeft: spacing.screen - 4,
  },
  title: {
    flexShrink: 1,
  },
  right: {
    marginLeft: 'auto',
  },
  pressed: {
    opacity: 0.6,
  },
});
