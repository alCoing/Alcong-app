import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Doodle } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { findMood } from '@/features/mood/moods';
import { josa } from '@/lib/text';
import type { Anniversary } from '@/lib/dday';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { MoodId } from '@/types';

/** D-day 커버 (Figma 130:103: "나 ♥ 상대" 칩, "우리가 만난 지", 일수, 🔥 스탬프) */
export function DdayCover({
  myName,
  partnerName,
  days,
  streak,
}: {
  myName: string;
  partnerName: string;
  days: number | null;
  streak: number;
}) {
  return (
    <Card rounded="cardLarge" style={styles.cover}>
      <View style={styles.coverTop}>
        <Chip style={styles.coupleChip}>
          <AppText variant="label" numberOfLines={1}>
            {myName}
            <AppText variant="label" color="primary">
              {' ♥ '}
            </AppText>
            {partnerName}
          </AppText>
        </Chip>
        {streak > 0 ? <Chip tone="pink">{`🔥 ${streak}일`}</Chip> : null}
      </View>
      <AppText color="inkTertiary" style={styles.coverLabel}>
        우리가 만난 지
      </AppText>
      <AppText variant="hero">{days ? `${days}일` : '-'}</AppText>
    </Card>
  );
}

/** 오늘의 주제 카드 (Figma 130:139) */
export function TopicCard({
  title,
  status,
  done,
  onPress,
}: {
  title: string;
  /** "3시간 43분 남음", "상대를 기다리는 중" */
  status: string;
  /** 내가 이미 그렸는지 */
  done: boolean;
  onPress: () => void;
}) {
  return (
    <Card style={styles.topic}>
      <View style={styles.flex}>
        <AppText variant="callout" color="primary" numberOfLines={1}>
          {`오늘의 주제 · ${status}`}
        </AppText>
        <AppText variant="display" numberOfLines={2}>
          {title}
        </AppText>
      </View>
      <Button
        label={done ? '보러 가기 →' : '그리기 →'}
        size="pill"
        variant={done ? 'soft' : 'primary'}
        onPress={onPress}
      />
    </Card>
  );
}

/** 오늘 기분 메모 (Figma 130:149: 나 / 상대 동그라미 + "기분 남기기 ✎") */
export function MoodNote({
  mine,
  partner,
  partnerName,
  onPress,
  style,
}: {
  mine: MoodId | null;
  partner: MoodId | null;
  partnerName: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Card rounded="note" style={[styles.mood, style]}>
      <AppText variant="input">오늘 기분</AppText>
      <View style={styles.moodRow}>
        <MoodCircle mood={mine} label={mine ? '나' : '나 · 아직'} />
        <MoodCircle mood={partner} label={partner ? partnerName : `${partnerName} · 아직`} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={mine ? '오늘 기분 바꾸기' : '오늘 기분 남기기'}
        hitSlop={8}
        onPress={onPress}
        style={({ pressed }) => pressed && styles.pressed}>
        <AppText variant="callout" color="primary" align="center">
          {mine ? '기분 바꾸기 ✎' : '기분 남기기 ✎'}
        </AppText>
      </Pressable>
    </Card>
  );
}

function MoodCircle({ mood, label }: { mood: MoodId | null; label: string }) {
  const def = findMood(mood);
  return (
    <View
      style={styles.moodCell}
      accessibilityLabel={`${label} ${def ? def.label : '아직 안 남김'}`}>
      {def ? (
        <View style={[styles.circle, styles.circleFilled]}>
          <PencilTexture />
          <AppText variant="callout" color="primary" numberOfLines={1}>
            {def.short}
          </AppText>
        </View>
      ) : (
        <View style={[styles.circle, styles.circleEmpty]}>
          <AppText variant="subtitle">?</AppText>
        </View>
      )}
      <AppText variant="footnote" color="inkSecondary" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

/** 다음 기념일 (Figma 137:2 아래: "D-3" 50 핑크 + 이름) */
export function AnniversaryCard({
  next,
  style,
}: {
  next: Anniversary | null;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Card rounded="note" style={[styles.small, style]}>
      <AppText variant="input">다가오는 날</AppText>
      {next ? (
        <>
          <AppText style={styles.dday} color="primary">
            {next.remain === 0 ? 'D-DAY' : `D-${next.remain}`}
          </AppText>
          <AppText color="inkSecondary">{next.label}</AppText>
        </>
      ) : (
        <AppText color="inkSecondary" style={styles.smallBody}>
          사귄 날짜를 넣으면 알려 줄게요
        </AppText>
      )}
    </Card>
  );
}

/** 우리 사진 (커플 사진, 없으면 손그림) + "바꾸기" */
export function OurPhotoCard({
  photo,
  busy,
  onChange,
  style,
}: {
  photo: string | null;
  busy: boolean;
  onChange: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Card rounded="note" style={[styles.small, style]}>
      <View style={styles.photoHead}>
        <AppText variant="input" style={styles.flex}>
          우리 사진
        </AppText>
        <Chip
          tone="pinkTexture"
          height={24}
          textVariant="footnote"
          onPress={busy ? undefined : onChange}>
          바꾸기
        </Chip>
      </View>
      <View style={styles.photoBox}>
        {photo ? (
          <Image
            source={photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessibilityLabel="우리 사진"
          />
        ) : (
          <Doodle name="ourPhoto" width={110} />
        )}
      </View>
    </Card>
  );
}

/** 채팅 미리보기 (상대 프로필, 마지막 메시지) */
export function ChatPreview({
  partnerName,
  partnerPhoto,
  last,
  unread,
  onPress,
}: {
  partnerName: string;
  partnerPhoto: string | null;
  last: string;
  unread: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${josa(partnerName, '과', '와')} 채팅, ${last}${unread > 0 ? `, 안 읽은 메시지 ${unread}개` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.chat, pressed && styles.pressed]}>
      <Avatar name={partnerName} photo={partnerPhoto} size={40} tone="primaryLight" />
      <View style={styles.flex}>
        <AppText
          variant="input"
          numberOfLines={1}>{`${josa(partnerName, '과', '와')} 채팅`}</AppText>
        <AppText variant="callout" color="inkSecondary" numberOfLines={1}>
          {last}
        </AppText>
      </View>
      {unread > 0 ? (
        <View style={styles.badge}>
          <AppText variant="footnote" color="white">
            {unread > 99 ? '99+' : String(unread)}
          </AppText>
        </View>
      ) : null}
      <AppText variant="subtitle" color="inkMuted">
        ›
      </AppText>
    </Pressable>
  );
}

export function HomeRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cover: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  coverTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coupleChip: {
    paddingHorizontal: spacing.md,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  coverLabel: {
    marginTop: spacing.xs,
  },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  mood: {
    flex: 1,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  moodCell: {
    alignItems: 'center',
    gap: 4,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circleEmpty: {
    borderWidth: borderWidth.dashed,
    borderStyle: 'dashed',
    borderColor: colors.lineDashed,
  },
  circleFilled: {
    backgroundColor: colors.primaryPale,
  },
  small: {
    flex: 1,
    minHeight: 150,
    padding: spacing.sm,
    gap: 2,
  },
  smallBody: {
    marginTop: spacing.xs,
  },
  dday: {
    fontSize: 50,
    lineHeight: 60,
    marginTop: spacing.xs,
  },
  photoHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoBox: {
    flex: 1,
    marginTop: spacing.xs,
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.polaroid,
    backgroundColor: colors.photo,
  },
  chat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
});
