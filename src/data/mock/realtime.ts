/**
 * 목업 실시간 연결. 가짜 상대(`partner.ts`)와 목업 Repository가 `emit`으로 이벤트를 냅니다.
 */
import type {
  OutgoingEvent,
  RealtimeClient,
  RealtimeEvent,
  RealtimeEventOf,
  RealtimeEventType,
} from '@/data/realtime';
import type { PresenceScreen, PresenceState } from '@/types';

type Listener = (event: RealtimeEvent) => void;

class MockRealtimeClient implements RealtimeClient {
  private listeners = new Map<RealtimeEventType, Set<Listener>>();
  private partnerPresence: PresenceState = { online: true, screen: 'home' };
  private myScreen: PresenceScreen = 'home';

  subscribe<T extends RealtimeEventType>(type: T, cb: (event: RealtimeEventOf<T>) => void) {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(cb as Listener);
    this.listeners.set(type, set);
    return () => {
      set.delete(cb as Listener);
    };
  }

  send(event: OutgoingEvent) {
    // 목업에는 받는 상대 기기가 없어서 버림
    void event;
  }

  setPresence(p: { screen: PresenceScreen }) {
    this.myScreen = p.screen;
  }

  getPartnerPresence(): PresenceState {
    return { ...this.partnerPresence };
  }

  /** 목업 전용: 내가 보고 있는 화면 (가짜 상대가 읽음 처리할 때 참고) */
  getMyScreen(): PresenceScreen {
    return this.myScreen;
  }

  /** 목업 전용: 이벤트 내기 */
  emit(event: RealtimeEvent) {
    this.listeners.get(event.type)?.forEach((cb) => cb(event));
  }

  /** 목업 전용: 상대 접속 상태 바꾸기 */
  setPartnerPresence(p: PresenceState) {
    this.partnerPresence = { ...p };
    this.emit({ type: 'presence', partner: { ...p } });
  }
}

export const mockRealtime = new MockRealtimeClient();
