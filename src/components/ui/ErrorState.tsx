import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { spacing } from '@/theme';

type Props = {
  onRetry: () => void;
  /** 다시 불러오는 중 (버튼에 로딩 표시) */
  retrying?: boolean;
  title?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * 불러오기 실패 안내 + 다시 시도.
 * Figma에 오류 화면이 없어서 빈 상태 문구와 같은 톤으로 맞췄습니다.
 */
export function ErrorState({
  onRetry,
  retrying = false,
  title = '불러오지 못했어요',
  style,
}: Props) {
  return (
    <View style={[styles.wrap, style]} accessibilityLiveRegion="polite">
      <AppText variant="subtitle" align="center">
        {title}
      </AppText>
      <AppText variant="label" color="inkSecondary" align="center">
        인터넷 연결을 확인하고 다시 시도해 주세요
      </AppText>
      <Button
        label="다시 시도"
        variant="outline"
        size="medium"
        fullWidth={false}
        loading={retrying}
        onPress={onRetry}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xxl,
  },
  button: {
    alignSelf: 'center',
    marginTop: spacing.xs,
  },
});
