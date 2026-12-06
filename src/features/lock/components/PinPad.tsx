import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, spacing } from '@/theme';

import { PIN_LENGTH } from '../pin';

type Props = {
  title: string;
  /** 제목 아래 안내 또는 오류 */
  message?: string | null;
  error?: boolean;
  value: string;
  onChange: (value: string) => void;
  /** 4자리를 다 누르면 */
  onComplete: (value: string) => void;
  disabled?: boolean;
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

/**
 * 4자리 비밀번호 입력 (Figma에 없음 → 코드 입력 화면 톤을 따름).
 * 시스템 키보드 대신 숫자 패드를 그려서 잠금 화면에서도 같은 모양으로 보이게 합니다.
 */
export function PinPad({ title, message, error, value, onChange, onComplete, disabled }: Props) {
  const press = (key: (typeof KEYS)[number]) => {
    if (disabled || key === '') return;
    void Haptics.selectionAsync();
    if (key === 'del') {
      onChange(value.slice(0, -1));
      return;
    }
    if (value.length >= PIN_LENGTH) return;
    const next = value + key;
    onChange(next);
    if (next.length === PIN_LENGTH) onComplete(next);
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="headline" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText
        variant="callout"
        color={error ? 'primary' : 'inkSecondary'}
        align="center"
        accessibilityLiveRegion="polite"
        style={styles.message}>
        {message ?? ' '}
      </AppText>
      <View
        style={styles.dots}
        accessible
        accessibilityLabel={`비밀번호 ${PIN_LENGTH}자리 중 ${value.length}자리 입력됨`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View
            key={i}
            style={[styles.dot, i < value.length && styles.dotOn, error && styles.dotError]}
          />
        ))}
      </View>
      <View style={styles.keys}>
        {KEYS.map((k, i) => (
          <Pressable
            key={i}
            disabled={disabled || k === ''}
            accessibilityRole={k === '' ? undefined : 'button'}
            accessibilityLabel={k === 'del' ? '지우기' : k || undefined}
            onPress={() => press(k)}
            style={({ pressed }) => [styles.key, pressed && k !== '' && styles.keyPressed]}>
            <AppText variant="sheetTitle" color={disabled ? 'inkFaint' : 'ink'}>
              {k === 'del' ? '←' : k}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  message: {
    marginTop: spacing.xs,
    minHeight: 22,
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.xxl,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: borderWidth.dashed,
    borderColor: colors.lineDashed,
  },
  dotOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dotError: {
    borderColor: colors.primary,
  },
  keys: {
    width: 288,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.sm,
  },
  key: {
    width: 96,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.primarySoft,
  },
});
