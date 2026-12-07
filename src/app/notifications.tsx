import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { ErrorState } from '@/components/ui/ErrorState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { NotifIcon } from '@/features/notification/components/NotifIcon';
import {
  useMarkAllNotificationsRead,
  useNotifications,
} from '@/features/notification/hooks/useNotifications';
import { notificationHref } from '@/features/notification/links';
import { useNow } from '@/hooks/useNow';
import { formatRelative } from '@/lib/time';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Notif } from '@/types';

/** 알림 (Figma 137:336) */
export default function NotificationsScreen() {
  const { data, isLoading, isError, refetch, isRefetching } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const nowTs = useNow();
  const hasUnread = useRef(false);
  const unread = !!data?.some((n) => !n.read);
  useEffect(() => {
    hasUnread.current = unread;
  }, [unread]);
  const { mutate } = markAllRead;

  // 보는 동안은 안 읽은 표시를 남겨 두고, 화면을 떠날 때 모두 읽음으로
  useFocusEffect(
    useCallback(
      () => () => {
        if (hasUnread.current) mutate();
      },
      [mutate],
    ),
  );

  const open = (n: Notif) => {
    router.push(notificationHref(n));
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <ScreenHeader title="알림" back />
      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(n) => n.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => <NotifRow item={item} nowTs={nowTs} onPress={open} />}
          ListEmptyComponent={
            isError ? (
              <ErrorState retrying={isRefetching} onRetry={() => void refetch()} />
            ) : (
              <AppText color="inkSecondary" align="center" style={styles.footer}>
                아직 알림이 없어요
              </AppText>
            )
          }
          ListFooterComponent={
            data && data.length > 0 ? (
              <AppText color="inkSecondary" align="center" style={styles.footer}>
                {data.some((n) => !n.read) ? '새 알림은 여기까지!' : '알림은 여기까지예요'}
              </AppText>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

function NotifRow({
  item,
  nowTs,
  onPress,
}: {
  item: Notif;
  nowTs: number;
  onPress: (n: Notif) => void;
}) {
  const time = formatRelative(item.createdAt, nowTs);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.read ? '' : '안 읽음, '}${item.title}, ${item.body}, ${time}`}
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.card,
        !item.read && styles.unread,
        pressed && styles.pressed,
      ]}>
      <NotifIcon kind={item.kind} />
      <View style={styles.texts}>
        <AppText variant="label" numberOfLines={1}>
          {item.title}
        </AppText>
        <AppText variant="caption" numberOfLines={2}>
          {item.body}
        </AppText>
        <AppText variant="footnote" color="inkSecondary">
          {time}
        </AppText>
      </View>
      {item.image ? (
        <View style={styles.thumb}>
          <Image source={item.image} style={styles.thumbImage} contentFit="contain" />
        </View>
      ) : null}
      {!item.read ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  loading: {
    marginTop: spacing.xxxl,
  },
  list: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: 14,
  },
  card: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: spacing.sm,
    borderRadius: radius.button,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  unread: {
    backgroundColor: colors.unread,
  },
  pressed: {
    opacity: 0.7,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  thumb: {
    width: 52,
    height: 52,
    padding: 4,
    borderRadius: radius.polaroid,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  thumbImage: {
    flex: 1,
  },
  dot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  footer: {
    marginTop: spacing.lg,
  },
});
