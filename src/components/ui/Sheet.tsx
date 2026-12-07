import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, spacing } from '@/theme';

type Props = {
  open: boolean;
  /** 사용자가 닫을 때 (✕, 바깥 누르기, 아래로 끌기, 뒤로가기). 여기서 open을 false로 바꿔 주세요 */
  onClose: () => void;
  title?: string;
  /** 오른쪽 위 ✕ 표시 (기본 true) */
  showClose?: boolean;
  children: ReactNode;
};

const OPEN_MS = 280;
const CLOSE_MS = 220;
/** 손잡이를 이만큼 끌어내리거나 빠르게 내리면 닫힘 */
const DRAG_CLOSE_DISTANCE = 80;
const DRAG_CLOSE_VELOCITY = 800;
const BACKDROP_OPACITY = 0.45;
/** 시트가 화면 위쪽에 닿지 않게 남기는 여백 */
const TOP_GAP = 24;

/**
 * 아래에서 올라오는 시트 (Figma 137:285, 143:363, 143:494).
 * 위 모서리 28, 손잡이 44×5, 제목 28, 좌우 여백 24, 뒤 막은 ink 45%.
 * 내용 높이에 맞춰 열리고, 손잡이·제목 줄을 아래로 끌어 닫습니다 (내용 안의 휠·스크롤과 겹치지 않게).
 * RN Modal 위에 직접 그립니다. @gorhom/bottom-sheet는 Android에서 시트가 안 보이는 버그가 있어 쓰지 않습니다.
 */
export function Sheet({ open, onClose, title, showClose = true, children }: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // 닫히는 애니메이션이 끝날 때까지 Modal을 남겨 둠
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    if (!mounted) return;
    if (open) {
      drag.set(0);
      progress.set(withTiming(1, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) }));
    } else {
      progress.set(
        withTiming(0, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [open, mounted, progress, drag]);

  const pan = usePanGesture({
    enabled: open,
    activeOffsetY: 8,
    onUpdate: (e) => {
      'worklet';
      drag.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > DRAG_CLOSE_DISTANCE || e.velocityY > DRAG_CLOSE_VELOCITY) {
        scheduleOnRN(onClose);
      } else {
        drag.set(withTiming(0, { duration: 180 }));
      }
    },
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * BACKDROP_OPACITY,
  }));
  const sheetStyle = useAnimatedStyle(() => {
    // 크기를 재기 전에는 화면 높이만큼 내려 둬서 보이지 않게 함
    const height = sheetHeight.get() || windowHeight;
    return { transform: [{ translateY: (1 - progress.get()) * height + drag.get() }] };
  });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]} pointerEvents="none" />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
        />
        <KeyboardAvoidingView behavior="padding" style={styles.avoid} pointerEvents="box-none">
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={onClose}
            onLayout={(e) => sheetHeight.set(e.nativeEvent.layout.height)}
            style={[styles.sheet, { maxHeight: windowHeight - insets.top - TOP_GAP }, sheetStyle]}>
            <GestureDetector gesture={pan}>
              <View style={styles.grab}>
                <View style={styles.handle} />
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
                        onPress={onClose}
                        style={styles.close}>
                        <AppText variant="headline">✕</AppText>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </GestureDetector>
            <View style={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}>
              {children}
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.ink,
  },
  avoid: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: borderWidth.hairline,
    borderBottomWidth: 0,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  grab: {
    paddingTop: 10,
    paddingHorizontal: 24,
    paddingBottom: spacing.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.disabledLine,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  title: {
    flex: 1,
  },
  close: {
    marginLeft: 'auto',
  },
  content: {
    paddingHorizontal: 24,
    gap: spacing.lg,
  },
});
