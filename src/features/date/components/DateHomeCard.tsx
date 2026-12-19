import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { MascotGuide } from '@/features/mascot/components/MascotGuide';
import { useMascotGuide } from '@/features/mascot/useMascotGuide';
import { useNow } from '@/hooks/useNow';
import { formatElapsed } from '@/lib/dateFormat';
import { spacing } from '@/theme';

import { useActiveDate } from '../hooks/useDates';
import { useStartDateFlow } from '../hooks/useDateFlow';
import { useDateDeviceStore } from '../store';

/**
 * 홈의 데이트 진입점 (임시: 홈 재구성 이슈에서 다듬는다).
 * `hideGuide`: 홈 인사 같은 다른 안내가 떠 있는 동안은 마스코트를 겹쳐 보이지 않는다.
 * 진행 중이면 이어 보기, 상대가 시작했으면 합류하기, 아니면 시작 버튼.
 */
export function DateHomeCard({ hideGuide = false }: { hideGuide?: boolean }) {
  const { data: active, isPending } = useActiveDate();
  const joinedId = useDateDeviceStore((s) => s.joinedId);
  const partnerName = usePartnerName();
  const startFlow = useStartDateFlow();
  const nowTs = useNow(1000);

  const idle = !isPending && !active;
  const guide = useMascotGuide('date.beforeStart', {}, idle && !hideGuide);

  if (isPending) return null;

  if (active) {
    const mine = joinedId === active.id;
    const partnerStarted = active.startedBy === 'partner' && !mine;
    return (
      <Card rounded="cardLarge" style={styles.card}>
        <AppText variant="cardTitle">
          {partnerStarted ? `${partnerName}님이 데이트를 시작했어요` : '데이트 기록 중'}
        </AppText>
        <AppText variant="hero" color="primary">
          {formatElapsed(nowTs - active.startedAt)}
        </AppText>
        <Button
          label={partnerStarted ? '합류하기' : '이어 보기'}
          size="medium"
          loading={startFlow.pending}
          onPress={partnerStarted ? startFlow.run : () => router.push('/date/active')}
        />
      </Card>
    );
  }

  return (
    <View style={styles.idle}>
      {guide.visible ? <MascotGuide {...guide.props} /> : null}
      <Button label="데이트 시작" loading={startFlow.pending} onPress={startFlow.run} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.xs },
  idle: { gap: spacing.sm },
});
