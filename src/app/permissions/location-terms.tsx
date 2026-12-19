import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CheckRow } from '@/components/ui/CheckRow';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextLink } from '@/components/ui/TextLink';
import { useLocationConsentStore } from '@/features/date/permissions/store';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { LOCATION_TERMS_URL } from '@/lib/links';
import { colors, spacing } from '@/theme';

/** 약관 요약 (전문은 웹). 항목은 위치정보법상 고지해야 하는 내용을 쉬운 말로 줄인 것 */
const SUMMARY = [
  '알콩은 데이트 중에만 내 위치를 수집하고, 데이트를 끝내면 바로 멈춰요.',
  '수집한 위치는 이동 경로와 머문 곳을 지도에 그리는 데에만 써요.',
  '위치는 연결된 상대에게만 보여요. 나와 상대 말고 다른 사람에게는 주지 않아요.',
  '동의하지 않아도 채팅과 기분 같은 다른 기능은 그대로 쓸 수 있어요. 데이트 기록만 쓸 수 없어요.',
];

/** 위치정보 이용약관 동의. 동의 시각을 기기에 저장하고, 동의가 없으면 데이트를 시작할 수 없다 */
export default function LocationTermsScreen() {
  const [checked, setChecked] = useState(false);
  const agree = useLocationConsentStore((s) => s.agreeTerms);

  const openFull = () => {
    if (!LOCATION_TERMS_URL) {
      Alert.alert('전문은 곧 열려요', '약관 전문 페이지를 준비하고 있어요.');
      return;
    }
    void Linking.openURL(LOCATION_TERMS_URL);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="위치정보 이용약관" back />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MascotGuide pose="think" text="데이트 길을 기록하려면 위치 약관에 동의해 줘요." />
        <Card rounded="cardLarge" style={styles.card}>
          {SUMMARY.map((line, i) => (
            <View key={line} style={styles.item}>
              <AppText variant="callout" color="primary">
                {i + 1}
              </AppText>
              <AppText variant="callout" color="inkSecondary" style={styles.itemText}>
                {line}
              </AppText>
            </View>
          ))}
        </Card>
        <TextLink label="전문 보기" onPress={openFull} style={styles.fullLink} />
      </ScrollView>

      <View style={styles.bottom}>
        <CheckRow
          checked={checked}
          onChange={setChecked}
          label="위치기반서비스 이용약관에 동의해요 (필수)"
        />
        <Button
          label="동의하고 계속"
          disabled={!checked}
          onPress={() => {
            agree();
            // 이어서 위치 권한 안내로. 이 화면은 스택에서 빼서 뒤로 가기로 돌아오지 않게 한다
            router.replace('/permissions/location');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.screen, gap: spacing.md },
  card: { padding: spacing.md, gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm },
  itemText: { flex: 1 },
  fullLink: { alignSelf: 'flex-start' },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md, gap: spacing.xs },
});
