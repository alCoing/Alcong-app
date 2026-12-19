import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { useStartDateFlow } from '@/features/date/hooks/useDateFlow';
import { useDateDeviceStore, useLiveTrack } from '@/features/date/store';
import { useNow } from '@/hooks/useNow';
import { formatDistance, formatElapsed } from '@/lib/dateFormat';
import { pathLengthMeters } from '@/lib/geo';
import { spacing } from '@/theme';
import type { DateSession } from '@/types';

import { dateCardState } from '../dateCard';

/**
 * 홈의 핵심 영역: 데이트 카드.
 * 평소엔 큰 '데이트 시작' 버튼, 내가 기록 중이면 경과 시간·거리와 진행 화면 이동,
 * 상대가 시작했으면 "OO님이 데이트 중이에요 · 합류하기".
 * 위치·약관 권한 확인은 `useStartDateFlow`가 맡는다.
 * `active`: undefined면 아직 불러오는 중이라 아무것도 그리지 않는다.
 */
export function DateStartCard({
  active,
  partnerName,
}: {
  active: DateSession | null | undefined;
  partnerName: string;
}) {
  const joinedId = useDateDeviceStore((s) => s.joinedId);
  const startFlow = useStartDateFlow();

  if (active === undefined) return null;
  const state = dateCardState(active, joinedId);

  if (state === 'idle') {
    return (
      <Card rounded="cardLarge" style={styles.card}>
        <AppText variant="cardTitle">오늘 데이트 기록할까요?</AppText>
        <AppText variant="callout" color="inkSecondary">
          걸은 길과 머문 곳, 찍은 사진이 자동으로 모여요.
        </AppText>
        <Button label="데이트 시작" loading={startFlow.pending} onPress={startFlow.run} />
      </Card>
    );
  }

  if (state === 'partner' && active) {
    return (
      <Card rounded="cardLarge" style={styles.card}>
        <View style={styles.titleRow}>
          <AppText variant="cardTitle" style={styles.flex}>
            {`${partnerName}님이 데이트 중이에요`}
          </AppText>
          <Chip tone="pink" height={24} textVariant="footnote">
            진행 중
          </Chip>
        </View>
        <Elapsed startedAt={active.startedAt} />
        <Button label="합류하기" loading={startFlow.pending} onPress={startFlow.run} />
      </Card>
    );
  }

  if (!active) return null;
  return (
    <Card rounded="cardLarge" style={styles.card}>
      <View style={styles.titleRow}>
        <AppText variant="cardTitle" style={styles.flex}>
          데이트 기록 중
        </AppText>
        <Chip tone="pink" height={24} textVariant="footnote">
          진행 중
        </Chip>
      </View>
      <Elapsed startedAt={active.startedAt} sessionId={active.id} />
      <Button label="진행 화면으로" onPress={() => router.push('/date/active')} />
    </Card>
  );
}

/** 경과 시간 (+ 내 기록 중이면 지금까지 이동 거리). 1초마다 다시 그려서 이 조각만 갱신한다 */
function Elapsed({ startedAt, sessionId }: { startedAt: number; sessionId?: string }) {
  const nowTs = useNow(1000);
  const points = useLiveTrack((s) => (sessionId && s.sessionId === sessionId ? s.points : null));
  return (
    <View style={styles.stats}>
      <AppText variant="hero" color="primary">
        {formatElapsed(Math.max(0, nowTs - startedAt))}
      </AppText>
      {points ? (
        <AppText variant="callout" color="inkSecondary">
          {`${formatDistance(pathLengthMeters(points.map((p) => ({ latitude: p.lat, longitude: p.lng }))))} 이동`}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm },
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stats: { gap: spacing.xxs },
});
