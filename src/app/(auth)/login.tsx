import { Image } from 'expo-image';
import { Alert, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useSignIn } from '@/features/auth/hooks/useSession';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Provider } from '@/types';

/** 로고 아래 캐릭터 순서와 크기 (Figma 166:3~166:8) */
const CHARACTERS: { key: string; label: string; image: number; width: number; height: number }[] = [
  {
    key: 'dalcong',
    label: '달콩',
    image: require('@/assets/images/characters/dalkong.png'),
    width: 112,
    height: 106,
  },
  {
    key: 'alcong',
    label: '알콩',
    image: require('@/assets/images/characters/alkong.png'),
    width: 110,
    height: 140,
  },
  {
    key: 'kongkong',
    label: '콩콩',
    image: require('@/assets/images/characters/kongkong.png'),
    width: 112,
    height: 106,
  },
];
const CHARACTERS_WIDTH = CHARACTERS.reduce((sum, c) => sum + c.width, 0);
const CHARACTERS_PADDING = spacing.lg;
const CHARACTERS_MIN_GAP = spacing.xs;

const PROVIDERS: { provider: Provider; label: string; variant: 'kakao' | 'apple' | 'outline' }[] = [
  { provider: 'kakao', label: '카카오로 시작하기', variant: 'kakao' },
  { provider: 'apple', label: 'Apple로 시작하기', variant: 'apple' },
  { provider: 'google', label: 'Google로 시작하기', variant: 'outline' },
];

/** 로그인 (Figma 130:3). Apple 로그인은 iOS에서만 지원해 Android에서는 숨깁니다. */
export default function LoginScreen() {
  // 세 캐릭터가 Figma(402 폭) 크기로 다 들어가지 않는 좁은 화면에서는 같이 줄임
  const { width: screenW } = useWindowDimensions();
  const charScale = Math.min(
    1,
    (screenW - CHARACTERS_PADDING * 2 - CHARACTERS_MIN_GAP * 2) / CHARACTERS_WIDTH,
  );
  const signIn = useSignIn();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.top}>
        <AppText variant="label" color="inkTertiary" align="center">
          Our Picture Diary
        </AppText>
        <View style={styles.logoRow}>
          <AppText variant="logo" align="center" accessibilityRole="header">
            알콩
          </AppText>
          <View style={styles.heart}>
            <AppText variant="button" color="primary">
              ♥
            </AppText>
          </View>
        </View>
        <AppText variant="display" color="primary" align="center">
          둘이서 남기는 데이트 기록
        </AppText>
      </View>

      <View style={styles.middle}>
        <View style={styles.characters}>
          {CHARACTERS.map(({ key, label, image, width, height }) => (
            <View key={key} style={styles.character}>
              <Image
                source={image}
                style={{ width: width * charScale, height: height * charScale }}
                contentFit="contain"
                accessibilityIgnoresInvertColors
              />
              <AppText color="inkSecondary">{label}</AppText>
            </View>
          ))}
        </View>
        <AppText variant="subtitle" align="center">
          오늘도 같이 그려볼까?
        </AppText>
      </View>

      <View style={styles.bottom}>
        {PROVIDERS.filter(({ provider }) => provider !== 'apple' || Platform.OS === 'ios').map(
          ({ provider, label, variant }) => (
            <Button
              key={provider}
              label={label}
              variant={variant}
              size="login"
              disabled={signIn.isPending && signIn.variables !== provider}
              loading={signIn.isPending && signIn.variables === provider}
              onPress={() =>
                signIn.mutate(provider, {
                  onError: (e) => {
                    Alert.alert('로그인하지 못했어요', e.message);
                  },
                })
              }
            />
          ),
        )}
        <AppText variant="footnote" color="inkSecondary" align="center" style={styles.terms}>
          시작하면 이용약관과 개인정보처리방침에 동의하게 돼요
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  top: {
    paddingTop: spacing.xxl,
    alignItems: 'center',
  },
  logoRow: {
    justifyContent: 'center',
  },
  /** 로고 오른쪽 위 하트 동그라미 (Figma 130:41: 34×34) */
  heart: {
    position: 'absolute',
    right: -54,
    top: 26,
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xxxl,
  },
  characters: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: CHARACTERS_PADDING,
  },
  character: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  bottom: {
    paddingHorizontal: spacing.xxxl,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  terms: {
    marginTop: spacing.md,
  },
});
