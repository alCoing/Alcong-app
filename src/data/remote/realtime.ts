/**
 * 서버 Socket.IO(`/rt`) 연결. 서버 이벤트를 앱의 `RealtimeEvent`로 바꿔서 내보냅니다.
 * - 끊겼다가 다시 이어지면 놓친 이벤트를 쿼리 다시 불러오기로 메웁니다 (`resync`).
 */
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';

import type {
  OutgoingEvent,
  RealtimeClient,
  RealtimeEvent,
  RealtimeEventOf,
  RealtimeEventType,
} from '@/data/realtime';
import { now } from '@/lib/clock';
import type { PresenceScreen, PresenceState } from '@/types';

import type { ApiMessage } from './apiTypes';
import { messageTime, rememberMessageTime } from './chatCache';
import { SOCKET_URL } from './config';
import { getAccessToken } from './http';
import { getMyId } from './identity';
import { toMessage } from './mappers';

type Listener = (event: RealtimeEvent) => void;

class RemoteRealtimeClient implements RealtimeClient {
  private listeners = new Map<RealtimeEventType, Set<Listener>>();
  private socket: Socket | null = null;
  private started = false;
  private everConnected = false;
  private partnerPresence: PresenceState = { online: false, screen: null };
  private appStateSub: { remove: () => void } | null = null;

  // ── 연결 ──

  /** 로그인한 뒤 호출. 이미 연결돼 있으면 그대로 둠 */
  start() {
    if (this.started) return;
    this.started = true;
    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: false,
      reconnection: true,
      reconnectionDelayMax: 10_000,
      // 연결·재연결마다 최신 access token을 받아 감 (만료됐으면 갱신)
      auth: (cb) => {
        void getAccessToken().then((token) => cb({ token: token ?? '' }));
      },
    });
    this.socket = socket;
    this.bind(socket);
    socket.connect();
    this.appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && this.socket && !this.socket.connected) this.socket.connect();
    });
  }

  /** 로그아웃·탈퇴 때 호출 */
  stop() {
    this.started = false;
    this.everConnected = false;
    this.appStateSub?.remove();
    this.appStateSub = null;
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = null;
    this.partnerPresence = { online: false, screen: null };
  }

  private bind(socket: Socket) {
    socket.on('connect', () => {
      if (this.everConnected) this.emit({ type: 'resync' });
      this.everConnected = true;
    });
    socket.on('connect_error', (e) => console.warn('[realtime] 연결 실패', e.message));

    socket.on('couple:connected', () => this.emit({ type: 'couple.connected' }));
    socket.on('couple:updated', () => this.emit({ type: 'couple.updated' }));
    socket.on('couple:disconnected', () => this.emit({ type: 'couple.updated' }));
    socket.on('mood:updated', () => this.emit({ type: 'mood.updated' }));
    // 서버가 아직 보내는 옛 이벤트(펫, 주제, 그림, 캔버스)는 리스너를 달지 않아 그냥 무시됩니다

    // 데이트 이벤트 (서버 #35 계획: date:started, date:ended, date:summary-ready).
    // TODO: 서버 payload가 정해지면 맞춘다. 지금은 알림만 받아 캐시를 다시 불러온다.
    socket.on('date:started', () => this.emit({ type: 'resync' }));
    socket.on('date:ended', () => this.emit({ type: 'resync' }));
    socket.on('date:summary-ready', () => this.emit({ type: 'resync' }));

    // 수첩 (서버 #35 계획: journal:updated). 서버 payload가 정해지면 pageId를 담아 보낸다
    socket.on('journal:updated', () => this.emit({ type: 'notebook.updated' }));

    socket.on('chat:message', (m: ApiMessage) => {
      rememberMessageTime(m.id, Date.parse(m.createdAt));
      this.emit({ type: 'message.new', message: toMessage(m, getMyId(), null) });
    });
    socket.on('chat:read', (e: { userId: string; lastReadMessageId: string }) => {
      if (e.userId === getMyId()) return;
      this.emit({ type: 'message.read', until: messageTime(e.lastReadMessageId) ?? now() });
    });

    socket.on('presence:update', (e: { userId: string; online: boolean }) => {
      if (e.userId === getMyId()) return;
      this.partnerPresence = { online: e.online, screen: e.online ? 'home' : null };
      this.emit({ type: 'presence', partner: { ...this.partnerPresence } });
    });
  }

  // ── RealtimeClient ──

  subscribe<T extends RealtimeEventType>(type: T, cb: (event: RealtimeEventOf<T>) => void) {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(cb as Listener);
    this.listeners.set(type, set);
    return () => {
      set.delete(cb as Listener);
    };
  }

  send(event: OutgoingEvent) {
    const socket = this.socket;
    if (!socket?.connected) return;
    if (event.type === 'chat.typing') socket.volatile.emit('chat:typing');
  }

  setPresence(p: { screen: PresenceScreen }) {
    // 서버는 화면 정보를 받지 않음
    void p;
  }

  getPartnerPresence(): PresenceState {
    return { ...this.partnerPresence };
  }

  // ── 내부 ──

  private emit(event: RealtimeEvent) {
    this.listeners.get(event.type)?.forEach((cb) => cb(event));
  }
}

export const remoteRealtime = new RemoteRealtimeClient();
