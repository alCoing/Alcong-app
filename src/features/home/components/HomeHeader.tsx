import { router, type Href } from 'expo-router';
import type { FC } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { SvgProps } from 'react-native-svg';

import Bell from '@/assets/icons/bell.svg';
import Settings from '@/assets/icons/settings.svg';
import Widgets from '@/assets/icons/widgets.svg';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { colors, spacing } from '@/theme';

type Props = {
  /** "26.11.25 수" */
  dateLabel: string;
  unreadCount: number;
};

/** 홈 머리 (Figma 130:96: "알콩" 34 + 날짜 칩, 오른쪽 위젯·알림·설정 아이콘) */
export function HomeHeader({ dateLabel, unreadCount }: Props) {
  return (
    <View style={styles.row}>
      <AppText variant="title" accessibilityRole="header">
        알콩
      </AppText>
      <Chip tone="warm" height={26} textVariant="caption">
        {dateLabel}
      </Chip>
      <View style={styles.flex} />
      <HeaderIcon Icon={Widgets} label="위젯" href="/widgets" />
      <HeaderIcon
        Icon={Bell}
        label={unreadCount > 0 ? `알림, 안 읽은 알림 ${unreadCount}개` : '알림'}
        href="/notifications"
        dot={unreadCount > 0}
      />
      <HeaderIcon Icon={Settings} label="설정" href="/settings" />
    </View>
  );
}

function HeaderIcon({
  Icon,
  label,
  href,
  dot,
}: {
  Icon: FC<SvgProps>;
  label: string;
  href: Href;
  dot?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.icon, pressed && styles.pressed]}>
      <Icon width={24} height={24} color={colors.ink} />
      {dot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  icon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  dot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.paper,
  },
});
