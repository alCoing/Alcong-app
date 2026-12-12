/**
 * 실시간 연결 인터페이스. 실시간 서버는 서버 쪽에서 제공하고, 앱은 이 인터페이스로만 씁니다.
 * 이벤트를 받으면 react-query 캐시를 갱신합니다 (`hooks/useRealtimeSync`). 화면은 쿼리만 구독합니다.
 */
import type {
  Drawing,
  Message,
  Notif,
  PresenceScreen,
  PresenceState,
  StrokeChunk,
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
  | { type: 'drawing.new'; drawing: Drawing }
  | { type: 'canvas.stroke'; stroke: StrokeChunk }
  | { type: 'canvas.cursor'; x: number; y: number; color: string }
  /** 상대가 자기 선을 실행 취소함 */
  | { type: 'canvas.removed'; strokeId: string }
  /** 상대가 캔버스를 모두 지움 */
  | { type: 'canvas.cleared' }
  | { type: 'topic.partnerSubmitted' }
  /** 둘 다 제출해서 공개됨 */
  | { type: 'topic.revealed' }
  | { type: 'presence'; partner: PresenceState }
  | { type: 'pet.updated' }
  | { type: 'mood.updated' }
  | { type: 'notification.new'; notification: Notif }
  /** 연결이 끊겼다 이어져서 놓친 이벤트가 있을 수 있음. 화면 데이터를 모두 다시 불러옴 */
  | { type: 'resync' };

export type RealtimeEventType = RealtimeEvent['type'];

export type RealtimeEventOf<T extends RealtimeEventType> = Extract<RealtimeEvent, { type: T }>;

/** 내 기기에서 상대에게 보내는 이벤트 */
export type OutgoingEvent =
  | { type: 'canvas.stroke'; stroke: StrokeChunk }
  | { type: 'canvas.cursor'; x: number; y: number; color: string }
  | { type: 'canvas.removed'; strokeId: string }
  | { type: 'canvas.cleared' }
  | { type: 'chat.typing' };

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
