import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';
import type { SvgProps } from 'react-native-svg';

import NotiChat from '@/assets/icons/noti-chat.svg';
import NotiDateStart from '@/assets/icons/noti-date-start.svg';
import NotiDateSummary from '@/assets/icons/noti-date-summary.svg';
import NotiNotebook from '@/assets/icons/noti-notebook.svg';
import NotiStar from '@/assets/icons/noti-star.svg';
import type { NotifKind } from '@/types';

/** 종류별 아이콘 (Figma 137:336: 별 = 소식, 말풍선 = 채팅, 위치 핀 = 데이트 시작, 점선 길 = 요약, 수첩 = 수첩. 새 3개는 같은 톤으로 직접 그림) */
const ICONS: Record<NotifKind, FC<SvgProps>> = {
  chat: NotiChat,
  anniversary: NotiStar,
  couple: NotiStar,
  dateStart: NotiDateStart,
  dateSummary: NotiDateSummary,
  notebook: NotiNotebook,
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
