import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { ErrorState } from '@/components/ui/ErrorState';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { useTabBarInset } from '@/components/ui/TabBar';
import { realtime } from '@/data';
import { AttachPanel, type AttachMode } from '@/features/chat/components/AttachPanel';
import { ChatInput } from '@/features/chat/components/ChatInput';
import { MessageRow } from '@/features/chat/components/MessageRow';
import { useChatSender, useMarkMessagesRead, useMessages } from '@/features/chat/hooks/useMessages';
import { buildChatRows, type ChatRow } from '@/features/chat/rows';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { formatTopicDate } from '@/features/topic/format';
import { useKeyboardVisible } from '@/hooks/useKeyboardVisible';
import { usePartnerPresence } from '@/hooks/useRealtimeSync';
import { borderWidth, colors, spacing, tabBar } from '@/theme';
import type { DateKey, Drawing } from '@/types';

/** 채팅 (Figma 131:152, 첨부 141:90, 스티커 141:205, 그림 고르기 141:376) */
export default function ChatScreen() {
  const tabInset = useTabBarInset();
  const keyboardVisible = useKeyboardVisible();
  const partnerName = usePartnerName();
  const { data: couple } = useCouple();
  const presence = usePartnerPresence();

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useMessages();
  const { pending, send, retry, discard } = useChatSender();
  const markRead = useMarkMessagesRead();
  const [attach, setAttach] = useState<AttachMode | null>(null);
  const [focused, setFocused] = useState(false);

  const messages = data?.pages.flatMap((p) => p.items) ?? [];
  const rows = buildChatRows(messages, pending, !!hasNextPage);
  // 가장 최근의 안 읽은 상대 메시지 (최신순이라 처음 찾은 것)
  const latestUnreadId = messages.find((m) => m.author === 'partner' && !m.readAt)?.id ?? null;

  useFocusEffect(
    useCallback(() => {
      realtime.setPresence({ screen: 'chat' });
      setFocused(true);
      return () => {
        realtime.setPresence({ screen: 'home' });
        setFocused(false);
        setAttach(null);
      };
    }, []),
  );

  // 보고 있는 동안 상대 메시지는 바로 읽음 처리.
  // 같은 메시지로는 한 번만 요청해서, 실패해도 계속 다시 부르지 않음 (새 메시지가 오거나 다시 들어오면 재시도)
  const { mutate: markAllRead } = markRead;
  const markedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!focused) {
      markedFor.current = null;
      return;
    }
    if (latestUnreadId && markedFor.current !== latestUnreadId) {
      markedFor.current = latestUnreadId;
      markAllRead();
    }
  }, [focused, latestUnreadId, markAllRead]);

  const closeAttach = () => setAttach(null);

  const toggleAttach = () => {
    if (attach) {
      closeAttach();
    } else {
      Keyboard.dismiss();
      setAttach('menu');
    }
  };

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (result.canceled || !result.assets[0]) return;
      send({ kind: 'image', image: result.assets[0].uri });
      closeAttach();
    } catch {
      Alert.alert('사진을 열 수 없어요', '설정에서 사진 접근 권한을 확인해 주세요.');
    }
  };

  const sendSticker = (id: string) => {
    send({ kind: 'sticker', sticker: id });
    closeAttach();
  };

  const sendDrawing = (d: Drawing) => {
    send({ kind: 'drawing', drawingId: d.id, image: d.image });
    closeAttach();
  };

  const onPressFailed = (tempId: string) => {
    Alert.alert('메시지를 보내지 못했어요', undefined, [
      { text: '삭제', style: 'destructive', onPress: () => discard(tempId) },
      { text: '취소', style: 'cancel' },
      { text: '다시 보내기', onPress: () => retry(tempId) },
    ]);
  };

  const renderItem = ({ item }: { item: ChatRow }) =>
    item.type === 'date' ? (
      <DateSeparator date={item.date} />
    ) : (
      <MessageRow
        message={item.message}
        pending={item.pending}
        partnerName={partnerName}
        partnerPhoto={couple?.partner.photo}
        showAvatar={item.showAvatar}
        showTime={item.showTime}
        onPressFailed={onPressFailed}
      />
    );

  // 키보드가 올라오면 탭바가 키보드 뒤로 가므로 아래 여백을 줄임
  const bottom = keyboardVisible ? spacing.xs : tabInset;

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.header}>
        <AppText
          variant="pageTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}>
          {partnerName}
        </AppText>
        <View style={styles.status} accessibilityLabel={presence.online ? '접속 중' : '오프라인'}>
          <View
            style={[
              styles.dot,
              { backgroundColor: presence.online ? colors.leaf : colors.inkFaint },
            ]}
          />
          <AppText variant="footnote">{presence.online ? '접속 중' : '오프라인'}</AppText>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.flex} />
        ) : isError && !data ? (
          <View style={[styles.flex, styles.center]}>
            <ErrorState retrying={isRefetching} onRetry={() => void refetch()} />
          </View>
        ) : (
          <FlatList
            inverted
            data={rows}
            keyExtractor={(row) => row.key}
            renderItem={renderItem}
            style={styles.flex}
            contentContainerStyle={styles.list}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
            }}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined
            }
            ListEmptyComponent={
              <AppText color="inkSecondary" align="center" style={styles.empty}>
                {`${partnerName}에게 첫 메시지를 보내 보세요`}
              </AppText>
            }
          />
        )}
        <View style={[styles.bottom, { paddingBottom: bottom }]}>
          <ChatInput
            attachOpen={!!attach}
            onToggleAttach={toggleAttach}
            onFocus={closeAttach}
            onSend={(text) => send({ kind: 'text', text })}
          />
          {attach ? (
            <AttachPanel
              mode={attach}
              onChangeMode={setAttach}
              onPickPhoto={() => void pickPhoto()}
              onSendSticker={sendSticker}
              onSendDrawing={sendDrawing}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** 날짜 구분 (Figma 131:217: 연한 핑크 + 텍스처, 모서리 2) */
function DateSeparator({ date }: { date: DateKey }) {
  return (
    <View style={styles.dateRow}>
      <View style={styles.dateChip}>
        <PencilTexture />
        <AppText variant="callout">{formatTopicDate(date)}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  title: {
    flexShrink: 1,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 26,
    paddingHorizontal: 11,
    borderRadius: 13,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  list: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: 18,
  },
  empty: {
    marginTop: spacing.xxl,
    // 뒤집힌 목록이라 빈 안내도 뒤집어서 바로 보이게
    transform: [{ scaleY: -1 }],
  },
  bottom: {
    paddingHorizontal: tabBar.sideInset,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  dateRow: {
    alignItems: 'center',
  },
  dateChip: {
    minWidth: 108,
    height: 26,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 2,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.primarySoft,
  },
});
