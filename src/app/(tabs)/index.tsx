import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useTabBarInset } from '@/components/ui/TabBar';
import { colors, spacing } from '@/theme';

const characters = [
  { name: '달콩', source: require('@/assets/images/characters/dalkong.png'), height: 106 },
  { name: '알콩', source: require('@/assets/images/characters/alkong.png'), height: 140 },
  { name: '콩콩', source: require('@/assets/images/characters/kongkong.png'), height: 106 },
];

/**
 * 0단계 확인용 홈 화면: 폰트, 색상 토큰, 캐릭터 에셋이 제대로 나오는지 봅니다.
 * 7단계에서 실제 홈(Figma 130:70)으로 교체합니다.
 */
export default function HomeScreen() {
  const bottomInset = useTabBarInset();

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={[styles.content, { paddingBottom: bottomInset }]}>
        <AppText variant="label" color="inkTertiary" align="center">
          Our Picture Diary
        </AppText>
        <AppText variant="logo" align="center">
          알콩
        </AppText>
        <AppText variant="display" color="primary" align="center">
          둘이서 쓰는 그림일기
        </AppText>

        <View style={styles.characters}>
          {characters.map((c) => (
            <View key={c.name} style={styles.character}>
              <Image
                source={c.source}
                style={{ width: 112, height: c.height }}
                contentFit="contain"
              />
              <AppText color="inkSecondary">{c.name}</AppText>
            </View>
          ))}
        </View>

        <AppText variant="subtitle" align="center">
          우리가 만난 지 97일
        </AppText>

        {__DEV__ ? (
          <Button
            label="컴포넌트 카탈로그 (개발용)"
            variant="outline"
            size="medium"
            onPress={() => router.push('/dev/catalog')}
            style={{ marginTop: spacing.xxl }}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
    gap: spacing.xs,
  },
  characters: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginVertical: spacing.xxl,
  },
  character: {
    alignItems: 'center',
    gap: spacing.xs,
  },
});
