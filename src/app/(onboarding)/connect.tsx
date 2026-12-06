import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Doodle } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { SegmentTab } from '@/components/ui/SegmentTab';
import { TextLink } from '@/components/ui/TextLink';
import { OnboardingLayout } from '@/features/auth/components/OnboardingLayout';
import { useSession, useSignOut } from '@/features/auth/hooks/useSession';
import { MyCodeCard } from '@/features/couple/components/MyCodeCard';
import { enterCodeMessage } from '@/features/couple/enterCodeMessage';
import { useEnterCode, useInvite } from '@/features/couple/hooks/useCouple';
import { takePendingInvite } from '@/features/couple/pendingInvite';
import { isCompleteCode, normalizeCode } from '@/lib/inviteCode';
import { spacing } from '@/theme';

type Tab = 'make' | 'enter';

const TABS = [
  { value: 'make', label: '내 코드 만들기' },
  { value: 'enter', label: '코드 입력하기' },
] as const;

/**
 * 커플 연결 (Figma 136:2 내 코드, 136:46 코드 입력, 136:87 만료 코드).
 * 상대가 내 코드를 입력하면 실시간 이벤트로 커플 정보가 바뀌어 다음 단계로 넘어갑니다.
 */
export default function ConnectScreen() {
  const name = useSession().data?.user.name ?? '';
  const signOut = useSignOut();
  const [tab, setTab] = useState<Tab>('make');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const invite = useInvite();
  const enterCode = useEnterCode();

  // 초대 링크로 들어왔으면 코드 입력 탭에 채워 둠
  useEffect(() => {
    takePendingInvite().then((pending) => {
      if (!pending) return;
      setTab('enter');
      setCode(pending);
    });
  }, []);

  const submit = (value = code) => {
    if (!isCompleteCode(value) || enterCode.isPending) return;
    enterCode.mutate(value, {
      onSuccess: (result) => setError(result.ok ? null : enterCodeMessage(result)),
      onError: () => setError('연결하지 못했어요. 잠시 뒤에 다시 시도해 주세요.'),
    });
  };

  return (
    <OnboardingLayout
      step={0}
      title={`${name}님, 반가워요\n상대와 연결해 주세요`}
      subtitle="한 명이 코드를 만들고, 다른 한 명이 입력하면 연결돼요."
      footer={
        <TextLink
          label="다른 계정으로 로그인"
          variant="label"
          color="inkSecondary"
          underline
          onPress={() => signOut.mutate()}
          style={styles.center}
        />
      }>
      <SegmentTab options={TABS} value={tab} onChange={setTab} />

      {tab === 'make' ? (
        <View style={styles.section}>
          <MyCodeCard invite={invite.data} onExpired={() => invite.refetch()} />
          <View style={styles.waiting}>
            <Doodle name="waiting" />
            <AppText variant="subtitle" align="center">
              상대를 기다리는 중
            </AppText>
            <AppText variant="label" color="inkSecondary" align="center">
              상대가 코드를 입력하면 바로 다음 단계로 넘어가요
            </AppText>
          </View>
        </View>
      ) : (
        <View style={styles.section}>
          <AppText>상대에게 받은 6자리 코드</AppText>
          <CodeInput
            value={code}
            onChange={(next) => {
              setCode(next);
              setError(null);
            }}
            normalize={normalizeCode}
            error={error}
            onComplete={(value) => submit(value)}
          />
          <Button
            label="연결하기"
            disabled={!isCompleteCode(code)}
            loading={enterCode.isPending}
            onPress={() => submit()}
          />
          <View style={styles.doodle}>
            <Doodle name={error ? 'oops' : 'thinking'} />
          </View>
        </View>
      )}
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  waiting: {
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  doodle: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
  },
  center: {
    alignSelf: 'center',
  },
});
