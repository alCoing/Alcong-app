import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Doodle, type DoodleName } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { borderWidth, colors, spacing } from '@/theme';

type Props = {
  open: boolean;
  title: string;
  body?: string;
  /** 위 일러스트 (Figma: disconnect, logout, withdraw) */
  doodle?: DoodleName;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** 확인 처리 중 */
  loading?: boolean;
};

/**
 * 가운데 확인 창 (Figma 143:625, 143:778, 143:920: 폭 326, r24).
 * Figma에는 위험(빨강) 색이 없어서 확인 버튼은 모두 핑크입니다.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  doodle,
  confirmLabel,
  cancelLabel = '취소',
  onConfirm,
  onCancel,
  loading,
}: Props) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        {/* 바깥 막: 화면 읽기에서는 빼고 창 안 버튼으로 닫음 */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessible={false}
          importantForAccessibility="no"
        />
        <View style={styles.card} accessibilityViewIsModal>
          {doodle ? (
            <View style={styles.doodle}>
              <Doodle name={doodle} />
            </View>
          ) : null}
          <AppText variant="dialogTitle" align="center" accessibilityRole="header">
            {title}
          </AppText>
          {body ? (
            <AppText variant="label" color="inkSecondary" align="center" style={styles.body}>
              {body}
            </AppText>
          ) : null}
          <View style={styles.buttons}>
            <Button
              label={cancelLabel}
              variant="outline"
              size="dialog"
              onPress={onCancel}
              style={styles.button}
            />
            <Button
              label={confirmLabel}
              size="dialog"
              loading={loading}
              onPress={onConfirm}
              style={styles.button}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 38,
    backgroundColor: colors.dim,
  },
  card: {
    width: '100%',
    maxWidth: 326,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 22,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 24,
  },
  doodle: {
    alignItems: 'center',
    marginBottom: 6,
  },
  body: {
    marginTop: 10,
    lineHeight: 24,
  },
  buttons: {
    flexDirection: 'row',
    gap: 14,
    marginTop: spacing.xxl,
  },
  button: {
    flex: 1,
  },
});
