import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { colors, spacing } from '@/theme';

import { MAX_FAILS } from '../pin';
import { disableLock, enableLock, verifyPin } from '../store';
import { PinPad } from './PinPad';

/** enable: 새로 켜기, change: 지금 PIN 확인 뒤 새로, disable: 지금 PIN 확인 뒤 끄기 */
export type PinSetupMode = 'enable' | 'change' | 'disable';

type Step = 'current' | 'new' | 'confirm';

type Props = {
  mode: PinSetupMode | null;
  onClose: () => void;
};

/** 앱 잠금 켜기·바꾸기·끄기 (전체 화면 모달) */
export function PinSetupModal({ mode, onClose }: Props) {
  return (
    <Modal
      visible={mode !== null}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      {mode ? <PinSetupBody key={mode} mode={mode} onClose={onClose} /> : null}
    </Modal>
  );
}

const TITLES: Record<Step, string> = {
  current: '지금 비밀번호',
  new: '새 비밀번호',
  confirm: '한 번 더 눌러 주세요',
};

function PinSetupBody({ mode, onClose }: { mode: PinSetupMode; onClose: () => void }) {
  const [step, setStep] = useState<Step>(mode === 'enable' ? 'new' : 'current');
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const fail = (text: string) => {
    setError(true);
    setMessage(text);
    setTimeout(() => setPin(''), 300);
  };

  const complete = async (value: string) => {
    setBusy(true);
    try {
      if (step === 'current') {
        const res = await verifyPin(value);
        if (!res.ok) {
          fail(
            res.retryAt
              ? '여러 번 틀려서 30초 뒤에 다시 할 수 있어요'
              : `비밀번호가 달라요 (${res.fails}/${MAX_FAILS})`,
          );
          return;
        }
        if (mode === 'disable') {
          await disableLock();
          onClose();
          return;
        }
        setStep('new');
        setPin('');
        setMessage(null);
        return;
      }
      if (step === 'new') {
        setFirst(value);
        setStep('confirm');
        setPin('');
        setMessage('같은 숫자를 한 번 더 눌러 주세요');
        return;
      }
      if (value !== first) {
        setStep('new');
        setFirst('');
        fail('두 번 누른 숫자가 달라요. 처음부터 다시 눌러 주세요');
        return;
      }
      await enableLock(value);
      onClose();
    } catch {
      fail('저장하지 못했어요. 다시 해 주세요');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
          <AppText variant="input" color="inkSecondary">
            닫기
          </AppText>
        </Pressable>
      </View>
      <View style={styles.body}>
        <PinPad
          title={TITLES[step]}
          message={message ?? (step === 'new' ? '앱을 열 때 누를 숫자 4자리' : null)}
          error={error}
          value={pin}
          disabled={busy}
          onChange={(v) => {
            setError(false);
            setPin(v);
          }}
          onComplete={complete}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
});
