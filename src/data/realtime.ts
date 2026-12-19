/**
 * 실시간 연결 인터페이스. 실시간 서버는 서버 쪽에서 제공하고, 앱은 이 인터페이스로만 씁니다.
 * 이벤트를 받으면 react-query 캐시를 갱신합니다 (`hooks/useRealtimeSync`). 화면은 쿼리만 구독합니다.
 */
import type {
  DatePhoto,
  DateSession,
  Message,
  Notif,
  PresenceScreen,
  PresenceState,
  Timestamp,
} from '@/types';

export type RealtimeEvent =
  /** 상대가 내 코드를 입력해서 연결됨 */
  | { type: 'couple.connected' }
  /** 사귄 날짜, 애칭, 연결 해제 등 커플 정보 변경 */
  | { type: 'couple.updated' }
  | { type: 'message.new'; message: Message }
  /** 상대가 이 시각까지의 내 메시지를 읽음 */
  | { type: 'message.read'; until: Timestamp }
  | { type: 'presence'; partner: PresenceState }
  | { type: 'mood.updated' }
  | { type: 'notification.new'; notification: Notif }
  /** 상대가 데이트를 시작함 (서버 `date:started`) */
  | { type: 'date.started'; session: DateSession }
  /** 데이트가 끝남. 상대가 끝냈을 때 (서버 `date:ended`) */
  | { type: 'date.ended'; session: DateSession }
  /** 종료 요약 계산 완료 (서버 `date:summary-ready`) */
  | { type: 'date.summary'; dateId: string }
  /** 상대가 사진을 더함 */
  | { type: 'date.photoAdded'; dateId: string; photo: DatePhoto }
  /** 상대가 수첩 페이지를 만들거나 고침 (서버 `journal:updated`). 월 전체를 다시 불러옴 */
  | { type: 'notebook.updated'; pageId?: string }
  /** 연결이 끊겼다 이어져서 놓친 이벤트가 있을 수 있음. 화면 데이터를 모두 다시 불러옴 */
  | { type: 'resync' };

export type RealtimeEventType = RealtimeEvent['type'];

export type RealtimeEventOf<T extends RealtimeEventType> = Extract<RealtimeEvent, { type: T }>;

/** 내 기기에서 상대에게 보내는 이벤트 */
export type OutgoingEvent = { type: 'chat.typing' };

export interface RealtimeClient {
  /** 구독. 돌려받은 함수를 부르면 해제 */
  subscribe<T extends RealtimeEventType>(
    type: T,
    cb: (event: RealtimeEventOf<T>) => void,
  ): () => void;
  send(event: OutgoingEvent): void;
  /** 내가 지금 보고 있는 화면 */
  setPresence(p: { screen: PresenceScreen }): void;
  /** 지금 알고 있는 상대 접속 상태. 바뀌면 `presence` 이벤트가 옴 */
  getPartnerPresence(): PresenceState;
}
