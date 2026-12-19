import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { SketchBorder } from '@/components/ui/SketchBorder';
import { colors, radius, spacing } from '@/theme';

type Props = { reason: 'no-key' | 'unsupported'; style?: StyleProp<ViewStyle> };

const MESSAGE = {
  'no-key': {
    title: '지도를 준비하고 있어요',
    body: '개발 환경에는 구글 지도 키가 아직 없어요. 키를 넣고 다시 빌드하면 지도가 보여요.',
  },
  unsupported: {
    title: '지도는 앱에서만 볼 수 있어요',
    body: '웹에서는 지도를 지원하지 않아요.',
  },
} as const;

/** 지도를 못 그릴 때 지도 자리에 보이는 안내 (앱이 죽지 않게) */
export function MapUnavailable({ reason, style }: Props) {
  const { title, body } = MESSAGE[reason];
  return (
    <View
      style={[styles.box, style]}
      accessibilityRole="text"
      accessibilityLabel={`${title}. ${body}`}>
      <AppText variant="button" align="center">
        {title}
      </AppText>
      <AppText variant="caption" color="inkSecondary" align="center">
        {body}
      </AppText>
      <SketchBorder radius={radius.card} dashed />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    backgroundColor: colors.canvas,
    borderRadius: radius.card,
  },
});
