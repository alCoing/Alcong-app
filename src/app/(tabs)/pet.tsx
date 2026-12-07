import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useState, type FC } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SvgProps } from 'react-native-svg';

import Lamp from '@/assets/images/room/lamp.svg';
import Rug from '@/assets/images/room/rug.svg';
import Sofa from '@/assets/images/room/sofa.svg';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { ErrorState } from '@/components/ui/ErrorState';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { Sheet } from '@/components/ui/Sheet';
import { StatBar } from '@/components/ui/StatBar';
import { useTabBarInset } from '@/components/ui/TabBar';
import { useDrawings } from '@/features/drawing/hooks/useDrawings';
import { PetRoom } from '@/features/pet/components/PetRoom';
import { ADULT_LEVEL, careCounter, EXP_GUIDE, levelLabel } from '@/features/pet/display';
import { useCare } from '@/features/pet/hooks/useCare';
import { useExpToday, usePet, useRoomItems, useToggleRoomItem } from '@/features/pet/hooks/usePet';
import { useTodayTopic } from '@/features/topic/hooks/useTopic';
import { josa } from '@/lib/text';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Pet, RoomItem } from '@/types';

const ITEM_ART: Record<string, FC<SvgProps>> = { rug: Rug, lamp: Lamp, sofa: Sofa };

/** 펫 (Figma 131:258, 아래 142:2) */
export default function PetScreen() {
  const bottomInset = useTabBarInset();
  const qc = useQueryClient();
  const { data: pet, isError, refetch, isRefetching } = usePet();
  const { data: expToday } = useExpToday();
  const { data: items = [] } = useRoomItems();
  const { data: today } = useTodayTopic();
  const { data: drawings } = useDrawings();
  const care = useCare();
  const [viewer, setViewer] = useState<number | null>(null);

  if (!pet) {
    return (
      <SafeAreaView edges={['top']} style={[styles.container, styles.center]}>
        {isError ? (
          <ErrorState retrying={isRefetching} onRetry={() => void refetch()} />
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </SafeAreaView>
    );
  }

  const name = pet.name ?? '펫';
  // 벽 액자: 둘이 그린 주제 그림을 먼저, 레벨이 오를수록 하나씩 늘어남 (최대 3)
  const all = drawings?.pages.flatMap((p) => p.items) ?? [];
  const ordered = [
    ...all.filter((d) => d.source === 'topic'),
    ...all.filter((d) => d.source !== 'topic'),
  ];
  const frames = ordered.slice(0, Math.min(3, Math.max(1, pet.level))).map((d) => d.image);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + spacing.lg }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
              void qc.invalidateQueries({ queryKey: ['pet'] });
            }}
            tintColor={colors.primary}
          />
        }>
        <View style={styles.header}>
          <AppText
            variant="pageTitle"
            accessibilityRole="header"
            style={styles.flex}
            numberOfLines={1}>
            {`${name}의 방`}
          </AppText>
          <Chip tone="green" textVariant="callout">
            {levelLabel(pet)}
          </Chip>
        </View>

        <PetRoom
          pet={pet}
          frames={frames}
          emptyWall={!!drawings}
          items={items}
          bounceKey={care.bounceKey}
          onPressFrame={setViewer}
        />

        <View style={styles.actions}>
          <CareButton
            title="밥 주기"
            counter={careCounter(pet, 'feed')}
            tone="primarySoft"
            disabled={care.busy}
            onPress={care.feed}
          />
          <CareButton
            title="쓰다듬기"
            counter={careCounter(pet, 'pat')}
            tone="primaryPale"
            disabled={care.busy}
            onPress={care.pat}
          />
        </View>

        <StatsCard pet={pet} name={name} />

        <View style={styles.card}>
          <View style={styles.row}>
            <AppText variant="subtitle" style={styles.flex}>
              경험치 얻는 법
            </AppText>
            <AppText variant="callout" color="inkSecondary">
              {expToday ? `오늘 ${expToday.gained}/${expToday.cap}` : ''}
            </AppText>
          </View>
          {EXP_GUIDE.map((g) => (
            <View key={g.label} style={styles.row}>
              <AppText variant="callout" style={styles.flex}>
                {`·  ${g.label}`}
              </AppText>
              <AppText variant="input" color="primary">{`+${g.exp}`}</AppText>
            </View>
          ))}
          {today && today.streak > 0 ? (
            <View style={styles.streakNote}>
              <PencilTexture />
              <AppText variant="label">{`${today.streak}일 연속 둘 다 완료 중!`}</AppText>
              <AppText variant="footnote" color="inkSecondary">
                {`연속이 끊겨도 ${josa(name, '이', '가')} 작아지지는 않아요.`}
              </AppText>
            </View>
          ) : null}
        </View>

        <AppText variant="subtitle" accessibilityRole="header">
          방 꾸미기
        </AppText>
        <RoomItems items={items} />
      </ScrollView>

      <FrameViewer images={frames} index={viewer} onClose={() => setViewer(null)} />
    </SafeAreaView>
  );
}

function CareButton({
  title,
  counter,
  tone,
  disabled,
  onPress,
}: {
  title: string;
  counter: string;
  tone: 'primarySoft' | 'primaryPale';
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, 오늘 ${counter}`}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.careButton,
        { backgroundColor: colors[tone] },
        pressed && styles.pressed,
      ]}>
      <PencilTexture />
      <AppText variant="subtitle">{title}</AppText>
      <AppText color="inkTertiary">{counter}</AppText>
    </Pressable>
  );
}

function StatsCard({ pet, name }: { pet: Pet; name: string }) {
  return (
    <View style={styles.card}>
      <AppText variant="subtitle">{`${name}의 상태`}</AppText>
      <StatBar
        label="배고픔"
        ratio={pet.hunger / 100}
        valueText={`${pet.hunger}%`}
        color="hunger"
      />
      <StatBar
        label="애정도"
        ratio={pet.affection / 100}
        valueText={`${pet.affection}%`}
        color="primary"
      />
      <StatBar
        label="경험치"
        ratio={pet.expToNext > 0 ? pet.exp / pet.expToNext : 1}
        valueText={`${pet.exp}/${pet.expToNext}`}
        color="leaf"
      />
      <AppText variant="callout" color="primary">
        {pet.stage === 'adult' ? '어른이 되었어요 ✿' : `Lv.${ADULT_LEVEL}가 되면 어른으로 자라요 ✿`}
      </AppText>
    </View>
  );
}

/** 방 꾸미기 (Figma 142:107): 가로로 넘기는 가구 목록 */
function RoomItems({ items }: { items: readonly RoomItem[] }) {
  const toggle = useToggleRoomItem();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.items}>
      {items.map((item) => {
        const Art = ITEM_ART[item.id];
        const status = !item.unlocked ? item.how : item.placed ? '배치 중' : '놓기';
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.unlocked ? status : `${item.how}에 열려요`}`}
            accessibilityState={{ disabled: !item.unlocked, selected: item.placed }}
            disabled={!item.unlocked || toggle.isPending}
            onPress={() => toggle.mutate(item.id)}
            style={[
              styles.item,
              item.placed && styles.itemPlaced,
              !item.unlocked && styles.itemLocked,
            ]}>
            <View style={styles.itemArt}>
              {Art ? (
                <Art width={100} height={70} />
              ) : (
                <AppText variant="display" color="inkFaint">
                  ?
                </AppText>
              )}
            </View>
            <AppText>{item.name}</AppText>
            <AppText
              variant="footnote"
              color={item.placed ? 'primary' : item.unlocked ? 'inkSecondary' : 'inkFaint'}>
              {status}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** 액자 그림 넘겨보기 */
function FrameViewer({
  images,
  index,
  onClose,
}: {
  images: readonly string[];
  index: number | null;
  onClose: () => void;
}) {
  const { width } = useWindowDimensions();
  const pageW = width - spacing.xl * 2;

  return (
    <Sheet open={index !== null} onClose={onClose} title="벽에 걸린 그림">
      {index !== null ? (
        <FlatList
          horizontal
          pagingEnabled
          data={images}
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: pageW, offset: pageW * i, index: i })}
          keyExtractor={(img, i) => `${i}-${img.slice(-12)}`}
          showsHorizontalScrollIndicator={false}
          style={{ width: pageW }}
          renderItem={({ item, index: i }) => (
            <View style={[styles.viewerPage, { width: pageW }]}>
              <Image
                source={item}
                style={styles.viewerImage}
                contentFit="contain"
                accessibilityLabel={`그림 ${i + 1} / ${images.length}`}
              />
              <AppText variant="footnote" color="inkSecondary" align="center">
                {`${i + 1} / ${images.length}`}
              </AppText>
            </View>
          )}
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xs,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 18,
  },
  careButton: {
    flex: 1,
    height: 58,
    borderRadius: radius.cardLarge,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 19,
  },
  pressed: {
    opacity: 0.75,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.cardLarge,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    paddingHorizontal: 17,
    paddingVertical: 14,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakNote: {
    marginTop: spacing.xxs,
    padding: spacing.sm,
    borderRadius: radius.note,
    backgroundColor: colors.primarySoft,
    overflow: 'hidden',
    gap: 2,
  },
  items: {
    gap: spacing.sm,
    paddingRight: spacing.screen,
  },
  item: {
    width: 112,
    paddingTop: 4,
    paddingBottom: spacing.sm,
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.surface,
    borderRadius: radius.cardLarge,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  itemPlaced: {
    backgroundColor: colors.unread,
  },
  itemLocked: {
    opacity: 0.55,
  },
  itemArt: {
    width: 100,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerPage: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  viewerImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surface,
  },
});
