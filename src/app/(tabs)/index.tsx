import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Polaroid } from '@/components/ui/Polaroid';
import { SpeechBubble } from '@/components/ui/SpeechBubble';
import { StickyNote } from '@/components/ui/StickyNote';
import { useTabBarInset } from '@/components/ui/TabBar';
import { useMessages } from '@/features/chat/hooks/useMessages';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useDrawings } from '@/features/drawing/hooks/useDrawings';
import {
  AnniversaryCard,
  ChatPreview,
  DdayCover,
  HomeRow,
  MoodNote,
  OurPhotoCard,
  TopicCard,
} from '@/features/home/components/HomeCards';
import { HomeHeader } from '@/features/home/components/HomeHeader';
import { LoadFailedNotice } from '@/features/home/components/LoadFailedNotice';
import { lastMessageText } from '@/features/home/text';
import { MoodSheet } from '@/features/mood/components/MoodSheet';
import { useSetMood, useTodayMood } from '@/features/mood/hooks/useMood';
import { useUnreadNotificationCount } from '@/features/notification/hooks/useNotifications';
import { PetFigure } from '@/features/pet/components/PetFigure';
import { careCounter, levelLabel, petSpeech } from '@/features/pet/display';
import { useCare } from '@/features/pet/hooks/useCare';
import { usePet } from '@/features/pet/hooks/usePet';
import { useMe, useUpdateCouplePhoto } from '@/features/settings/hooks/useProfile';
import { formatTopicDate } from '@/features/topic/format';
import { useTodayTopic } from '@/features/topic/hooks/useTopic';
import { useNow } from '@/hooks/useNow';
import { dateKey, formatDate } from '@/lib/date';
import { dPlus, upcomingAnniversaries } from '@/lib/dday';
import { formatRemaining } from '@/lib/time';
import { colors, spacing } from '@/theme';

/** 불러오는 중인 문구 자리: "없다"고 말하지 않되 줄 높이는 유지 (줄바꿈 없는 공백) */
const LOADING_TEXT = String.fromCharCode(0xa0);

/** 홈 (Figma 130:70, 아래 137:2) */
export default function HomeScreen() {
  const bottomInset = useTabBarInset();
  const qc = useQueryClient();
  const nowTs = useNow();
  const [refreshing, setRefreshing] = useState(false);
  const [moodOpen, setMoodOpen] = useState(false);

  const { data: me, isError: meFailed } = useMe();
  const { data: couple } = useCouple();
  const partnerName = usePartnerName();
  const { data: pet } = usePet();
  const { data: today, isError: todayFailed } = useTodayTopic();
  const { data: mood, isError: moodFailed } = useTodayMood();
  const setMood = useSetMood();
  const { data: partnerDrawings, isError: drawingsFailed } = useDrawings('partner');
  const { data: messages, isError: messagesFailed } = useMessages();
  const unreadNotifs = useUnreadNotificationCount();
  const updatePhoto = useUpdateCouplePhoto();
  const care = useCare();
  const { width: screenW } = useWindowDimensions();
  // 기분 메모와 폴라로이드가 한 줄에 반씩 (Figma 각 172)
  const half = Math.floor(Math.min((screenW - spacing.screen * 2 - spacing.sm) / 2, 240));

  const todayKey = dateKey(nowTs);
  const startedAt = couple?.startedAt ?? null;
  const days = startedAt ? dPlus(startedAt, nowTs) : null;
  const next = startedAt ? (upcomingAnniversaries(startedAt, 1, nowTs)[0] ?? null) : null;
  const latestDrawing = partnerDrawings?.pages[0]?.items[0] ?? null;
  // 한 번도 불러오지 못한 내용이 있으면 위에 안내 (다시 불러오다 실패한 건 이전 값을 그대로 보여 줌)
  const loadFailed =
    (meFailed && !me) ||
    (todayFailed && !today) ||
    (moodFailed && mood === undefined) ||
    (drawingsFailed && !partnerDrawings) ||
    (messagesFailed && !messages);

  const allMessages = messages?.pages.flatMap((p) => p.items) ?? [];
  const lastMessage = allMessages[0] ?? null;
  const unreadChat = allMessages.filter((m) => m.author === 'partner' && !m.readAt).length;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await qc.invalidateQueries();
    } finally {
      setRefreshing(false);
    }
  };

  const changePhoto = async () => {
    let res: ImagePicker.ImagePickerResult;
    try {
      res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    } catch {
      Alert.alert('사진을 열지 못했어요', '설정에서 사진 접근을 허용해 주세요.');
      return;
    }
    if (res.canceled || !res.assets[0]) return;
    updatePhoto.mutate(res.assets[0].uri, {
      onError: () => Alert.alert('사진을 바꾸지 못했어요', '잠시 뒤에 다시 해 주세요.'),
    });
  };

  const topic = today?.topic;
  const topicStatus = !topic
    ? ''
    : topic.revealed
      ? '둘 다 완료!'
      : topic.mine
        ? `${partnerName} 기다리는 중`
        : topic.deadline <= nowTs
          ? '마감됐어요'
          : `${formatRemaining(topic.deadline - nowTs)} 남음`;

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + spacing.lg }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }>
        <HomeHeader dateLabel={formatTopicDate(todayKey)} unreadCount={unreadNotifs} />

        {loadFailed ? <LoadFailedNotice retrying={refreshing} onRetry={onRefresh} /> : null}

        <DdayCover
          myName={me?.name ?? '나'}
          partnerName={partnerName}
          days={days}
          streak={today?.streak ?? 0}
        />

        {pet ? (
          <View style={styles.pet}>
            <SpeechBubble text={petSpeech(pet, today)} />
            <View style={styles.petRow}>
              <View style={styles.stickyLeft}>
                <StickyNote
                  title="밥 주기"
                  counter={careCounter(pet, 'feed')}
                  disabled={care.busy || !pet.hatched}
                  onPress={care.feed}
                />
              </View>
              <PetFigure pet={pet} width={120} height={148} bounceKey={care.bounceKey} />
              <View style={styles.stickyRight}>
                <StickyNote
                  title="쓰다듬기"
                  counter={careCounter(pet, 'pat')}
                  disabled={care.busy || !pet.hatched}
                  onPress={care.pat}
                />
              </View>
            </View>
            <View style={styles.petName}>
              <AppText variant="subtitle">{pet.name ?? '펫'}</AppText>
              <AppText variant="callout" color="inkTertiary">
                {levelLabel(pet)}
              </AppText>
            </View>
          </View>
        ) : null}

        {topic ? (
          <TopicCard
            title={topic.title}
            status={topicStatus}
            done={!!topic.mine}
            onPress={() => router.push('/topic')}
          />
        ) : null}

        <HomeRow>
          <MoodNote
            mine={mood?.mine ?? null}
            partner={mood?.partner ?? null}
            partnerName={partnerName}
            onPress={() => setMoodOpen(true)}
            style={{ height: half }}
          />
          <Polaroid
            image={latestDrawing?.image ?? null}
            caption={
              latestDrawing
                ? `${partnerName}의 그림`
                : partnerDrawings
                  ? '아직 그림이 없어요'
                  : LOADING_TEXT
            }
            date={latestDrawing ? formatDate(dateKey(latestDrawing.createdAt)).slice(2) : undefined}
            size={half}
            onPress={() => router.push('/drawing/history')}
          />
        </HomeRow>

        <HomeRow>
          <AnniversaryCard next={next} />
          <OurPhotoCard
            photo={couple?.photo ?? null}
            busy={updatePhoto.isPending}
            onChange={changePhoto}
          />
        </HomeRow>

        <ChatPreview
          partnerName={partnerName}
          partnerPhoto={couple?.partner.photo ?? null}
          last={
            lastMessage
              ? lastMessageText(lastMessage)
              : messages
                ? '첫 메시지를 보내 보세요'
                : LOADING_TEXT
          }
          unread={unreadChat}
          onPress={() => router.push('/chat')}
        />
      </ScrollView>

      <MoodSheet
        open={moodOpen}
        onClose={() => setMoodOpen(false)}
        selected={mood?.mine ?? null}
        partnerName={partnerName}
        onSelect={(id) => {
          setMoodOpen(false);
          setMood.mutate(id, {
            onError: () => Alert.alert('기분을 남기지 못했어요', '잠시 뒤에 다시 해 주세요.'),
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xs,
    gap: spacing.md,
  },
  pet: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  petRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stickyLeft: {
    transform: [{ rotate: '-3deg' }],
  },
  stickyRight: {
    transform: [{ rotate: '3deg' }],
  },
  petName: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
});
