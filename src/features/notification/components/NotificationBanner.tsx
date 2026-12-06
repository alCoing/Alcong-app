import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOutUp, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { realtime } from '@/data';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Notif } from '@/types';

import { notificationHref } from '../links';
import { NotifIcon } from './NotifIcon';

const SHOW_MS = 4000;

/**
 * 앱을 쓰는 중에 새 알림이 오면 위에 잠깐 띄우는 배너 (Figma 없음, 알림 카드 모양을 따름).
 * 이미 그 화면을 보고 있으면 띄우지 않습니다. 앱 단계가 'app'일 때만 그립니다.
 */
export function NotificationBanner() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const [notif, setNotif] = useState<Notif | null>(null);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(
    () =>
      realtime.subscribe('notification.new', (e) => {
        const href = notificationHref(e.notification);
        if (href === pathRef.current || pathRef.current === '/notifications') return;
        setNotif(e.notification);
      }),
    [],
  );

  useEffect(() => {
    if (!notif) return;
    const id = setTimeout(() => setNotif(null), SHOW_MS);
    return () => clearTimeout(id);
  }, [notif]);

  if (!notif) return null;

  return (
    <Animated.View
      key={notif.id}
      entering={SlideInUp.springify().damping(18)}
      exiting={FadeOutUp}
      style={[styles.wrap, { top: insets.top + spacing.xs }]}
      pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`새 알림, ${notif.title}, ${notif.body}`}
        accessibilityLiveRegion="polite"
        onPress={() => {
          setNotif(null);
          router.push(notificationHref(notif));
        }}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <NotifIcon kind={notif.kind} size={40} />
        <View style={styles.texts}>
          <AppText variant="label" numberOfLines={1}>
            {notif.title}
          </AppText>
          <AppText variant="caption" color="inkSecondary" numberOfLines={1}>
            {notif.body}
          </AppText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.button,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.unread,
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pressed: {
    opacity: 0.8,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
});
