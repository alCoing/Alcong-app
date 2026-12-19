import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextLink } from '@/components/ui/TextLink';
import { settingsPathHint, type GuideView } from '@/features/date/permissions/decide';
import {
  DisclosureCard,
  type DisclosureRow,
} from '@/features/date/permissions/components/DisclosureCard';
import { useLocationPermissionFlow } from '@/features/date/permissions/useLocationPermissionFlow';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { resolveGuide, type GuideKey } from '@/features/mascot/messages';
import { colors, spacing } from '@/theme';

const MASCOT_KEY: Record<GuideView, GuideKey> = {
  intro: 'permission.locationAlways',
  denied: 'permission.locationDenied',
  foreground: 'permission.locationForeground',
  blocked: 'permission.locationBlocked',
};

/** 시스템 팝업 전에 보여 주는 고지 (Android 필수 고지 + iOS 심사 설명과 같은 내용) */
const DISCLOSURE: DisclosureRow[] = [
  { label: '수집 정보', text: '데이트 중 두 사람의 위치(이동 경로)' },
  { label: '쓰는 곳', text: '데이트 길과 머문 곳을 지도에 기록해서 보여 줘요.' },
  {
    label: '기록하는 때',
    text: '데이트 중에만 기록해요. 화면이 꺼져도 이어서 기록하고, 데이트를 끝내면 바로 멈춰요. 데이트가 아닐 때는 위치를 읽지 않아요.',
  },
  { label: '보이는 사람', text: '연결된 상대에게만 보여요. 밖에 공유하지 않아요.' },
];

const INTRO_HOW: Record<string, string> = {
  ios: '다음에 뜨는 창에서 "앱을 사용하는 동안 허용"을 고르고, 이어서 나오는 "항상 허용으로 변경"을 눌러 주세요.',
  android:
    '다음에 뜨는 창에서 "앱 사용 중에만 허용"을 고르면 설정 화면이 열려요. 거기서 "항상 허용"을 골라 주세요.',
};

export default function LocationPermissionScreen() {
  const flow = useLocationPermissionFlow();
  const { view, choices } = flow;
  const guide = resolveGuide(MASCOT_KEY[view]);

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="위치 접근" back />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MascotGuide pose={guide.pose} text={guide.text} />

        {view === 'intro' ? (
          <>
            <DisclosureCard rows={DISCLOSURE} />
            <AppText variant="callout" color="inkTertiary">
              {INTRO_HOW[flow.os] ?? INTRO_HOW.android}
            </AppText>
          </>
        ) : null}

        {view === 'foreground' ? (
          <>
            <DisclosureCard
              rows={[
                {
                  label: '지금 상태',
                  text: '"앱 사용 중에만"이라서 앱을 켜 둔 동안만 기록돼요. 화면이 꺼지면 경로가 끊겨요.',
                },
                { label: '바꾸는 곳', text: settingsPathHint(flow.os) },
              ]}
            />
          </>
        ) : null}

        {view === 'blocked' ? (
          <DisclosureCard
            rows={[
              { label: '이유', text: '위치가 꺼져 있으면 데이트 길을 기록할 수 없어요.' },
              { label: '바꾸는 곳', text: settingsPathHint(flow.os) },
            ]}
          />
        ) : null}
      </ScrollView>

      <View style={styles.bottom}>
        {view === 'intro' ? (
          <Button label="동의하고 계속" loading={flow.busy} onPress={flow.request} />
        ) : null}
        {view === 'denied' ? (
          <Button label="다시 허용하기" loading={flow.busy} onPress={flow.request} />
        ) : null}
        {choices.openSettings ? <Button label="설정으로 이동" onPress={flow.openSettings} /> : null}
        {choices.foregroundOnly ? (
          <TextLink
            label="그래도 사용 중에만 기록하기"
            color="inkTertiary"
            onPress={flow.continueForegroundOnly}
            style={styles.link}
          />
        ) : null}
        <TextLink
          label="나중에 할게요"
          variant="caption"
          color="inkTertiary"
          onPress={() => router.back()}
          style={styles.link}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.screen, gap: spacing.md },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: spacing.md, gap: spacing.xs },
  link: { alignSelf: 'center', paddingVertical: spacing.xs },
});
