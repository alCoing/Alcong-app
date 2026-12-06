import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';

type Props = {
  title: string;
  subtitle?: string;
  /** 부제 크기: 연결 화면 15(callout), 정보·펫 화면 17(body) — Figma 기준 */
  subtitleSize?: 'callout' | 'body';
  style?: StyleProp<ViewStyle>;
};

/** 온보딩 큰 제목 + 부제 (Figma 136:9/136:10: 제목 32, 부제 inkSecondary 줄 간격 1.45) */
export function PageHeading({ title, subtitle, subtitleSize = 'callout', style }: Props) {
  const lineHeight = Math.round((subtitleSize === 'body' ? 17 : 15) * 1.45);

  return (
    <View style={[styles.wrap, style]}>
      <AppText variant="pageTitle" accessibilityRole="header">
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant={subtitleSize} color="inkSecondary" style={{ lineHeight }}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
});
