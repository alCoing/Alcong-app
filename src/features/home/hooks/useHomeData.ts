import { useMessages } from '@/features/chat/hooks/useMessages';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useActiveDate, useRecentDates } from '@/features/date/hooks/useDates';
import { useTodayMood } from '@/features/mood/hooks/useMood';
import { useUnreadNotificationCount } from '@/features/notification/hooks/useNotifications';
import { useMe } from '@/features/settings/hooks/useProfile';

/**
 * 홈 화면이 쓰는 데이터를 한곳에 모은다.
 * TODO(서버): 서버 `GET /home`이 나오면 이 훅 안을 응답 하나로 바꾼다. 화면은 그대로 둔다.
 */
export function useHomeData() {
  const me = useMe();
  const couple = useCouple();
  const partnerName = usePartnerName();
  const mood = useTodayMood();
  const messages = useMessages();
  const active = useActiveDate();
  const recent = useRecentDates(1);
  const unreadNotifications = useUnreadNotificationCount();

  const allMessages = messages.data?.pages.flatMap((p) => p.items) ?? [];

  return {
    me: me.data,
    couple: couple.data,
    partnerName,
    mood: mood.data,
    /** 진행 중인 데이트. 아직 모르면 undefined, 없으면 null */
    activeDate: active.data,
    /** 가장 최근에 끝난 데이트. 아직 모르면 undefined, 없으면 null */
    recentDate: recent.data ? (recent.data[0] ?? null) : undefined,
    lastMessage: allMessages[0] ?? null,
    messagesLoaded: !!messages.data,
    unreadChat: allMessages.filter((m) => m.author === 'partner' && !m.readAt).length,
    unreadNotifications,
    /** 한 번도 불러오지 못한 내용이 있는지 (다시 불러오다 실패한 건 이전 값을 그대로 보여 준다) */
    loadFailed:
      (me.isError && !me.data) ||
      (mood.isError && mood.data === undefined) ||
      (messages.isError && !messages.data) ||
      (recent.isError && !recent.data),
  };
}
