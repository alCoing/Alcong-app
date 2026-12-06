import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, spacing } from '@/theme';

type Props = {
  open: boolean;
  /** 닫힐 때 (✕, 바깥 누르기, 아래로 끌기 모두) */
  onClose: () => void;
  title?: string;
  /** 오른쪽 위 ✕ 표시 (기본 true) */
  showClose?: boolean;
  children: ReactNode;
};

/**
 * 아래에서 올라오는 시트 (Figma 137:285, 143:363, 143:494).
 * 위 모서리 28, 손잡이 44×5, 제목 28, 좌우 여백 24, 뒤 막은 ink 45%.
 * 내용 높이에 맞춰 열립니다. 시트 안 입력창은 TextField의 `inSheet`를 켜세요.
 */
export function Sheet({ open, onClose, title, showClose = true, children }: Props) {
  const ref = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();

  // 바깥에서 open=false로 닫을 때는 onClose를 다시 부르지 않도록 현재 값을 기억
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
    if (open) ref.current?.present();
    else ref.current?.dismiss();
  }, [open]);

  const handleDismiss = useCallback(() => {
    if (openRef.current) onClose();
  }, [onClose]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.45}
        style={[props.style, { backgroundColor: colors.ink }]}
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={ref}
      onDismiss={handleDismiss}
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handle}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize">
      <BottomSheetView style={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}>
        {title || showClose ? (
          <View style={styles.header}>
            {title ? (
              <AppText variant="sheetTitle" accessibilityRole="header" style={styles.title}>
                {title}
              </AppText>
            ) : null}
            {showClose ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="닫기"
                hitSlop={12}
                onPress={() => ref.current?.dismiss()}
                style={styles.close}>
                <AppText variant="headline">✕</AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {children}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.disabledLine,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 6,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
  close: {
    marginLeft: 'auto',
  },
});
