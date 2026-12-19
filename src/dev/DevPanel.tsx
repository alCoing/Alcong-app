import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { isUsingFakeRoute, setUseFakeRoute } from '@/features/date/location/devLocation';
import { isUsingFakePhotos, setUseFakePhotos } from '@/features/date/photos/devSource';
import { mockDevtools } from '@/data/mock/devtools';
import { useSession } from '@/features/auth/hooks/useSession';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { useTodayMood } from '@/features/mood/hooks/useMood';
import { useUnreadNotificationCount } from '@/features/notification/hooks/useNotifications';
import { usePartnerPresence } from '@/hooks/useRealtimeSync';
import { DAY, getClockOffset, HOUR, now } from '@/lib/clock';
import { dateKey, formatDate } from '@/lib/date';
import { dPlus } from '@/lib/dday';
import { setSimulatedOffline, useNetworkStore } from '@/lib/network';
import { formatTime } from '@/lib/time';
import { borderWidth, colors, radius, spacing } from '@/theme';

/**
 * 개발자 패널 (목업 단계, `__DEV__` 전용).
 * 샘플 커플로 바로 시작하고, 상대방 행동과 시간 흐름을 흉내 내서 화면 상태를 확인합니다.
 */
export function DevPanel() {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="개발자 패널 열기"
        onPress={() => setOpen(true)}
        style={[styles.fab, { top: insets.top + 96 }]}>
        <AppText variant="footnote" color="white">
          DEV
        </AppText>
      </Pressable>
      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}>
        <DevPanelContent onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function DevPanelContent({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  // 시간 오프셋처럼 쿼리 밖의 값이 바뀌었을 때 다시 그리기
  const [, setTick] = useState(0);

  const session = useSession().data;
  const couple = useCouple().data;
  const mood = useTodayMood().data;
  const unread = useUnreadNotificationCount();
  const presence = usePartnerPresence();
  const waitingForPartner = !!session && couple === null;

  const run = (fn: () => Promise<unknown> | unknown) => async () => {
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries();
    } finally {
      setBusy(false);
      setTick((n) => n + 1);
    }
  };

  const offset = getClockOffset();
  // 모듈 변수라 렌더 중에 읽으면 React Compiler가 값을 고정할 수 있어서 상태로 들고 있음
  const [failingReads, setFailingReads] = useState(mockDevtools.failReads.get);
  const [fakeRoute, setFakeRoute] = useState(isUsingFakeRoute);
  const [fakePhotos, setFakePhotos] = useState(isUsingFakePhotos);
  const simulatedOffline = useNetworkStore((st) => st.simulatedOffline);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.sheet}>
      <View style={styles.header}>
        <AppText variant="sheetTitle">개발자 패널</AppText>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
          <AppText color="inkSecondary">닫기</AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="caption" color="inkSecondary">
          목업 데이터와 가짜 상대방을 조작해요. 실제 앱에는 없는 도구예요.
        </AppText>

        <Card style={styles.status}>
          <StatusRow label="시각">
            {formatDate(dateKey())} {formatTime(now())}
            {offset !== 0 ? ` (+${formatOffset(offset)})` : ''}
          </StatusRow>
          <StatusRow label="로그인">
            {session ? `${session.user.name} (${session.user.provider})` : '안 함'}
          </StatusRow>
          <StatusRow label="커플">
            {!couple
              ? '연결 전'
              : !couple.startedAt
                ? '정보 입력 전'
                : `우리가 만난 지 ${dPlus(couple.startedAt)}일 · ${couple.partner.name}${presence.online ? ' 접속 중' : ' 오프라인'}`}
          </StatusRow>
          {mood ? (
            <StatusRow label="오늘 기분">
              {`나 ${mood.mine ?? '-'} · 상대 ${mood.partner ?? '-'}`}
            </StatusRow>
          ) : null}
          <StatusRow label="알림">{`안 읽음 ${unread}개`}</StatusRow>
        </Card>

        <Section title="빠른 시작">
          <ActionButton
            label="샘플 커플로 시작 (D+97)"
            disabled={busy}
            onPress={run(mockDevtools.startSample)}
          />
        </Section>

        {waitingForPartner ? (
          <Section title="커플 연결">
            <ActionButton
              label="상대가 내 코드를 입력함"
              disabled={busy}
              onPress={run(mockDevtools.partner.acceptInvite)}
            />
            <AppText variant="caption" color="inkSecondary">
              테스트 코드: {codeHint()}
            </AppText>
          </Section>
        ) : null}

        {couple ? (
          <Section title="상대방 행동">
            <ActionButton
              label="메시지 보내기"
              disabled={busy}
              onPress={run(mockDevtools.partner.sendMessage)}
            />
            <ActionButton
              label="오늘 기분 바꾸기"
              disabled={busy}
              onPress={run(mockDevtools.partner.setMood)}
            />
            <ActionButton
              label={presence.online ? '오프라인으로 바꾸기' : '접속 중으로 바꾸기'}
              disabled={busy}
              onPress={run(() => mockDevtools.partner.setOnline(!presence.online))}
            />
            <ActionButton
              label="데이트 시작하기"
              disabled={busy}
              onPress={run(mockDevtools.partner.startDate)}
            />
            <ActionButton
              label="데이트 끝내기"
              disabled={busy}
              onPress={run(mockDevtools.partner.endDate)}
            />
            <ActionButton
              label="데이트 사진 올리기"
              disabled={busy}
              onPress={run(mockDevtools.partner.addDatePhoto)}
            />
            <ActionButton
              label="수첩에 한마디 남기기"
              disabled={busy}
              onPress={run(mockDevtools.partner.writeNote)}
            />
            <ActionButton
              label="수첩에 스티커 붙이기"
              disabled={busy}
              onPress={run(mockDevtools.partner.addSticker)}
            />
          </Section>
        ) : null}

        <Section title="시간 이동">
          <ActionButton
            label="6시간 뒤로"
            disabled={busy}
            onPress={run(() => mockDevtools.advanceTime(6 * HOUR))}
          />
          <ActionButton
            label="하루 뒤로 (기념일 알림)"
            disabled={busy}
            onPress={run(() => mockDevtools.advanceTime(DAY))}
          />
          {offset !== 0 ? (
            <ActionButton
              label="지금 시각으로 돌아가기"
              disabled={busy}
              onPress={run(mockDevtools.resetTime)}
            />
          ) : null}
        </Section>

        <Section title="오류·연결">
          <ActionButton
            label={failingReads ? '불러오기 실패 흉내 끄기' : '불러오기 실패 흉내 켜기'}
            disabled={busy}
            onPress={run(() => {
              mockDevtools.failReads.set(!failingReads);
              setFailingReads(!failingReads);
            })}
          />
          <ActionButton
            label="캐시 비우고 처음부터 다시 불러오기"
            disabled={busy}
            onPress={() => {
              void qc.resetQueries();
            }}
          />
          <ActionButton
            label={simulatedOffline ? '오프라인 흉내 끄기' : '오프라인 흉내 켜기'}
            disabled={busy}
            onPress={run(() => setSimulatedOffline(!simulatedOffline))}
          />
        </Section>

        <Section title="데이트 위치">
          <ActionButton
            label={fakeRoute ? '가짜 이동 경로 끄기' : '가짜 이동 경로 재생 켜기'}
            onPress={() => {
              setUseFakeRoute(!fakeRoute);
              setFakeRoute(!fakeRoute);
            }}
          />
          <AppText variant="caption" color="inkSecondary">
            켜 두고 데이트를 시작하면 성수동~왕십리를 걷는 경로가 재생돼요.
          </AppText>
        </Section>

        <Section title="데이트 사진">
          <ActionButton
            label={fakePhotos ? '가짜 사진 3장 끄기' : '가짜 사진 3장 추가'}
            onPress={() => {
              setUseFakePhotos(!fakePhotos);
              setFakePhotos(!fakePhotos);
            }}
          />
          <AppText variant="caption" color="inkSecondary">
            켜 두면 사진 권한 없이도 데이트 시간대에 찍힌 사진 3장(위치 없음 2, 있음 1)이 찾아져요.
            진행 화면의 사진 개수와 올리기 화면을 확인할 수 있어요.
          </AppText>
        </Section>

        <Section title="기타">
          <ActionButton
            label="컴포넌트 카탈로그"
            onPress={() => {
              onClose();
              router.push('/dev/catalog');
            }}
          />
          <ActionButton
            label="모든 데이터 지우고 처음부터"
            disabled={busy}
            onPress={run(mockDevtools.resetAll)}
          />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function codeHint() {
  const label = { valid: '성공', expired: '만료', used: '이미 사용됨' } as const;
  return Object.entries(mockDevtools.testCodes)
    .map(([code, status]) => `${code} ${label[status]}`)
    .join(', ');
}

function formatOffset(ms: number) {
  const hours = Math.round(ms / HOUR);
  return hours >= 24 && hours % 24 === 0 ? `${hours / 24}일` : `${hours}시간`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="callout" color="inkTertiary">
        {title}
      </AppText>
      {children}
    </View>
  );
}

function StatusRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.statusRow}>
      <AppText variant="caption" color="inkTertiary" style={styles.statusLabel}>
        {label}
      </AppText>
      <AppText variant="caption" style={styles.statusValue}>
        {children}
      </AppText>
    </View>
  );
}

function ActionButton(props: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Button variant="outline" size="medium" {...props} />;
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 0,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    borderTopLeftRadius: radius.note,
    borderBottomLeftRadius: radius.note,
    backgroundColor: colors.ink,
    opacity: 0.85,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.md,
    borderBottomWidth: borderWidth.hairline,
    borderBottomColor: colors.divider,
  },
  content: {
    padding: spacing.screen,
    gap: spacing.xl,
  },
  status: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusLabel: {
    width: 72,
  },
  statusValue: {
    flex: 1,
  },
  section: {
    gap: spacing.xs,
  },
});
