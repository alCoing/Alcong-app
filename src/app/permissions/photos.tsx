import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextLink } from '@/components/ui/TextLink';
import { DisclosureCard } from '@/features/date/permissions/components/DisclosureCard';
import type { PhotoGuideView } from '@/features/date/photos/access';
import { usePhotoPermissionFlow } from '@/features/date/photos/usePhotoPermissionFlow';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { resolveGuide, type GuideKey } from '@/features/mascot/messages';
import { colors, spacing } from '@/theme';

const MASCOT_KEY: Record<PhotoGuideView, GuideKey> = {
  intro: 'permission.photos',
  limited: 'permission.photosLimited',
  denied: 'permission.photosDenied',
  blocked: 'permission.photosDenied',
};

/**
 * 사진 권한 안내. `dateId`가 있으면 허용 뒤 그 데이트의 사진 고르기 화면으로 간다.
 * iOS "선택한 사진만"은 막지 않고, 사진을 더 고르거나 직접 고르도록 안내한다.
 */
export default function PhotoPermissionScreen() {
  const { dateId } = useLocalSearchParams<{ dateId?: string }>();

  const onDone = useCallback(() => {
    // 사진 고르기 화면은 사진 모으기 작업에서 추가된다. 그때까지 dateId를 넘기는 곳은 없다
    if (dateId) router.replace({ pathname: '/date/photos/[id]', params: { id: dateId } } as never);
    else router.back();
  }, [dateId]);

  const flow = usePhotoPermissionFlow(onDone);
  const { view } = flow;
  const guide = resolveGuide(MASCOT_KEY[view]);

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="사진 접근" back />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MascotGuide pose={guide.pose} text={guide.text} />

        {view === 'intro' ? (
          <>
            <DisclosureCard
              rows={[
                { label: '수집 정보', text: '사진과 사진에 담긴 촬영 시간·찍힌 위치' },
                {
                  label: '쓰는 곳',
                  text: '데이트 시간대 사진을 찾아 모아 줘요. 지도에 찍힌 곳도 보여 줘요.',
                },
                {
                  label: '올리는 때',
                  text: '데이트 시간에 찍은 사진만 찾아요. 올릴 사진은 내가 고르고, 고른 것만 올려요.',
                },
                { label: '보이는 사람', text: '올린 사진은 연결된 상대에게만 보여요.' },
              ]}
            />
            <AppText variant="callout" color="inkTertiary">
              {flow.os === 'ios'
                ? '"선택한 사진만"을 고르면 자동으로 찾을 수 없어요. 그때는 사진을 더 고르거나 직접 골라 올릴 수 있어요.'
                : '다음에 뜨는 창에서 사진 접근을 허용해 주세요. 위치 정보도 함께 물어볼 수 있어요.'}
            </AppText>
          </>
        ) : null}

        {view === 'limited' ? (
          <DisclosureCard
            rows={[
              {
                label: '지금 상태',
                text: '"선택한 사진만" 허용이라, 고른 사진 안에서만 데이트 사진을 찾을 수 있어요.',
              },
              {
                label: '방법',
                text: '사진을 더 고르거나, 올릴 사진을 직접 골라서 올릴 수 있어요.',
              },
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
        {view === 'blocked' ? <Button label="설정으로 이동" onPress={flow.openSettings} /> : null}
        {view === 'limited' ? (
          <>
            <Button label="사진 더 고르기" onPress={flow.pickMore} />
            <TextLink
              label="이대로 계속하기"
              color="inkTertiary"
              onPress={flow.continueLimited}
              style={styles.link}
            />
          </>
        ) : null}
        <TextLink
          label="나중에 할게요"
          variant="caption"
          color="inkTertiary"
          onPress={flow.skip}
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
