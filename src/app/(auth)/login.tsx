import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { PET_SPECIES } from '@/constants/pets';
import { useSignIn } from '@/features/auth/hooks/useSession';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { PetSpecies, Provider } from '@/types';

/** 로고 아래 캐릭터 순서와 크기 (Figma 166:3~166:8) */
const CHARACTERS: { species: PetSpecies; width: number; height: number }[] = [
  { species: 'dalcong', width: 112, height: 106 },
  { species: 'alcong', width: 110, height: 140 },
  { species: 'kongkong', width: 112, height: 106 },
];

const PROVIDERS: { provider: Provider; label: string; variant: 'kakao' | 'apple' | 'outline' }[] = [
  { provider: 'kakao', label: '카카오로 시작하기', variant: 'kakao' },
  { provider: 'apple', label: 'Apple로 시작하기', variant: 'apple' },
  { provider: 'google', label: 'Google로 시작하기', variant: 'outline' },
];

/**
 * 로그인 (Figma 130:3).
 * 지금은 목업 로그인입니다. 실제 소셜 로그인은 서버 연동 때 붙입니다.
 */
export default function LoginScreen() {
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
          둘이서 쓰는 그림일기
        </AppText>
      </View>

      <View style={styles.middle}>
        <View style={styles.characters}>
          {CHARACTERS.map(({ species, width, height }) => (
            <View key={species} style={styles.character}>
              <Image
                source={PET_SPECIES[species].image}
                style={{ width, height }}
                contentFit="contain"
                accessibilityIgnoresInvertColors
              />
              <AppText color="inkSecondary">{PET_SPECIES[species].label}</AppText>
            </View>
          ))}
        </View>
        <AppText variant="subtitle" align="center">
          오늘도 같이 그려볼까?
        </AppText>
      </View>

      <View style={styles.bottom}>
        {PROVIDERS.map(({ provider, label, variant }) => (
          <Button
            key={provider}
            label={label}
            variant={variant}
            size="login"
            disabled={signIn.isPending && signIn.variables !== provider}
            loading={signIn.isPending && signIn.variables === provider}
            onPress={() => signIn.mutate(provider)}
          />
        ))}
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
    paddingHorizontal: spacing.lg,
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
