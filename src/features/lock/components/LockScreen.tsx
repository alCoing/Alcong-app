import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useSignOut } from '@/features/auth/hooks/useSession';
import { useNow } from '@/hooks/useNow';
import { colors, spacing } from '@/theme';

import { MAX_FAILS } from '../pin';
import { useLockStore, verifyPin } from '../store';
import { PinPad } from './PinPad';

/** 잠금 화면. 루트에서 다른 화면 위에 덮어 그립니다 (풀기 전에는 닫을 수 없음) */
export function LockScreen() {
  const retryAt = useLockStore((s) => s.retryAt);
  const fails = useLockStore((s) => s.fails);
  const nowTs = useNow(1000);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [forgot, setForgot] = useState(false);
  const signOut = useSignOut();

  const waiting = retryAt !== null && nowTs < retryAt;

  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setPin(''), 300);
    return () => clearTimeout(id);
  }, [error, pin]);

  const message = waiting
    ? `${Math.ceil((retryAt - nowTs) / 1000)}초 뒤에 다시 눌러 주세요`
    : error
      ? `비밀번호가 달라요 (${fails}/${MAX_FAILS})`
      : '비밀번호를 눌러 주세요';

  return (
    // 시트·다이얼로그(Modal)가 열려 있어도 그 위를 덮도록 Modal로 그림. 뒤로 가기로 닫히지 않음
    <Modal visible animationType="none" statusBarTranslucent onRequestClose={() => {}}>
      <SafeAreaView style={styles.container}>
        <Image
          source={require('@/assets/images/characters/alkong.png')}
          style={styles.character}
          contentFit="contain"
          accessibilityIgnoresInvertColors
        />
        <PinPad
          title="알콩 잠금"
          message={message}
          error={error || waiting}
          value={pin}
          disabled={waiting}
          onChange={(v) => {
            setError(false);
            setPin(v);
          }}
          onComplete={async (v) => {
            const res = await verifyPin(v);
            if (!res.ok) setError(true);
          }}
        />
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setForgot(true)}
          style={({ pressed }) => [styles.forgot, pressed && styles.pressed]}>
          <AppText variant="callout" color="inkSecondary">
            비밀번호를 잊었어요
          </AppText>
        </Pressable>
      </SafeAreaView>
      <ConfirmDialog
        open={forgot}
        doodle="logout"
        title="다시 로그인할까요?"
        body="로그아웃하면 잠금이 풀려요. 다시 로그인하면 그대로 이어서 쓸 수 있어요."
        confirmLabel="로그아웃"
        loading={signOut.isPending}
        onCancel={() => setForgot(false)}
        onConfirm={() =>
          signOut.mutate(undefined, {
            onSettled: () => setForgot(false),
          })
        }
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  character: {
    width: 90,
    height: 110,
    marginBottom: spacing.md,
  },
  forgot: {
    marginTop: spacing.xl,
  },
  pressed: {
    opacity: 0.6,
  },
});
