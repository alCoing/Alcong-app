import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';
import type { SvgProps } from 'react-native-svg';

import NotiChat from '@/assets/icons/noti-chat.svg';
import NotiStar from '@/assets/icons/noti-star.svg';
import type { NotifKind } from '@/types';

/** 종류별 아이콘 (Figma 137:336: 별 = 소식, 말풍선 = 채팅) */
const ICONS: Record<NotifKind, FC<SvgProps>> = {
  chat: NotiChat,
  anniversary: NotiStar,
  couple: NotiStar,
};

/** 알림 아이콘 원 (지름 46). 원 밖으로 나온 그림은 잘라냄 */
export function NotifIcon({ kind, size = 46 }: { kind: NotifKind; size?: number }) {
  const Icon = ICONS[kind];
  return (
    <View
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Icon width={size} height={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    overflow: 'hidden',
  },
});
