/**
 * 서버 Socket.IO(`/rt`) 연결. 서버 이벤트를 앱의 `RealtimeEvent`로 바꿔서 내보냅니다.
 * - 같이 그리기 방(`canvas:join`)은 캔버스 이벤트를 구독하는 동안에만 들어가 있습니다.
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
import type { PresenceScreen, PresenceState, StrokeChunk } from '@/types';

import type { ApiDrawing, ApiMessage, ApiStroke } from './apiTypes';
import { messageTime, rememberMessageTime } from './chatCache';
import { SOCKET_URL } from './config';
import { ApiError } from './errors';
import { getAccessToken } from './http';
import { getMyId } from './identity';
import { ERASE_COLOR, fromApiPoints, toApiPoints, toDrawing, toMessage } from './mappers';

type Listener = (event: RealtimeEvent) => void;

const ACK_TIMEOUT_MS = 10_000;
const DEFAULT_CURSOR_COLOR = '#2B2B2B';

interface Ack {
  ok: boolean;
  error?: { code?: string; message?: string; details?: Record<string, unknown> };
  [key: string]: unknown;
}

interface PointsPayload {
  strokeId: string;
  points: [number, number, number][];
  color: string;
  width: number;
  userId?: string;
}

class RemoteRealtimeClient implements RealtimeClient {
  private listeners = new Map<RealtimeEventType, Set<Listener>>();
  private socket: Socket | null = null;
  private started = false;
  private everConnected = false;
  private partnerPresence: PresenceState = { online: false, screen: null };
  private canvasUsers = 0;
  private joined: Promise<void> | null = null;
  /** 내가 보내는 선의 시작 시각 (좌표마다 붙이는 t의 기준) */
  private strokeStart = new Map<string, number>();
  /** 상대 선에서 이미 받은 좌표 수 (선이 끝나 전체가 올 때 중복을 뺌) */
  private partnerSent = new Map<string, number>();
  private partnerColor = DEFAULT_CURSOR_COLOR;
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
    this.joined = null;
    this.partnerPresence = { online: false, screen: null };
    this.strokeStart.clear();
    this.partnerSent.clear();
  }

  private bind(socket: Socket) {
    socket.on('connect', () => {
      this.joined = null;
      if (this.everConnected) this.emit({ type: 'resync' });
      this.everConnected = true;
      if (this.canvasUsers > 0) void this.ensureJoined().catch(() => {});
    });
    socket.on('disconnect', () => {
      this.joined = null;
    });
    socket.on('connect_error', (e) => console.warn('[realtime] 연결 실패', e.message));

    socket.on('couple:connected', () => this.emit({ type: 'couple.connected' }));
    socket.on('couple:updated', () => this.emit({ type: 'couple.updated' }));
    socket.on('couple:disconnected', () => this.emit({ type: 'couple.updated' }));
    socket.on('pet:updated', () => this.emit({ type: 'pet.updated' }));
    // 경험치가 오르면 펫 화면의 경험치 막대가 바뀜
    socket.on('xp:gained', () => this.emit({ type: 'pet.updated' }));
    socket.on('mood:updated', () => this.emit({ type: 'mood.updated' }));
    socket.on('topic:partner_submitted', () => this.emit({ type: 'topic.partnerSubmitted' }));
    socket.on('topic:revealed', () => this.emit({ type: 'topic.revealed' }));

    socket.on('drawing:received', (d: ApiDrawing) =>
      this.emit({ type: 'drawing.new', drawing: toDrawing(d, getMyId()) }),
    );

    socket.on('chat:message', (m: ApiMessage) => {
      rememberMessageTime(m.id, Date.parse(m.createdAt));
      this.emit({ type: 'message.new', message: toMessage(m, getMyId(), null) });
    });
    socket.on('chat:read', (e: { userId: string; lastReadMessageId: string }) => {
      if (e.userId === getMyId()) return;
      this.emit({ type: 'message.read', until: messageTime(e.lastReadMessageId) ?? now() });
    });

    socket.on('presence:update', (e: { userId: string; online: boolean; inCanvas: boolean }) => {
      if (e.userId === getMyId()) return;
      this.partnerPresence = {
        online: e.online,
        screen: !e.online ? null : e.inCanvas ? 'canvas' : 'home',
      };
      this.emit({ type: 'presence', partner: { ...this.partnerPresence } });
    });

    socket.on('canvas:points', (p: PointsPayload) => {
      if (p.userId === getMyId()) return;
      this.partnerColor = p.color === ERASE_COLOR ? this.partnerColor : p.color;
      const flat = fromApiPoints(p.points);
      this.partnerSent.set(p.strokeId, (this.partnerSent.get(p.strokeId) ?? 0) + flat.length);
      this.emit({ type: 'canvas.stroke', stroke: this.chunk(p, flat, false) });
    });
    socket.on('canvas:stroke_end', (s: ApiStroke) => {
      if (s.authorId === getMyId()) return;
      const flat = fromApiPoints(s.points);
      const sent = this.partnerSent.get(s.id) ?? 0;
      this.partnerSent.delete(s.id);
      const rest = flat.slice(sent);
      this.emit({
        type: 'canvas.stroke',
        stroke: this.chunk({ strokeId: s.id, color: s.color, width: s.width }, rest, true),
      });
    });
    socket.on('canvas:cursor', (c: { userId: string; x: number; y: number }) => {
      if (c.userId === getMyId()) return;
      this.emit({ type: 'canvas.cursor', x: c.x, y: c.y, color: this.partnerColor });
    });
    socket.on('canvas:undo', (e: { strokeId: string; userId: string }) => {
      if (e.userId === getMyId()) return;
      this.emit({ type: 'canvas.removed', strokeId: e.strokeId });
    });
    socket.on('canvas:clear', (e: { userId: string }) => {
      if (e.userId === getMyId()) return;
      this.emit({ type: 'canvas.cleared' });
    });
  }

  private chunk(
    p: { strokeId: string; color: string; width: number },
    points: number[],
    done: boolean,
  ): StrokeChunk {
    return {
      strokeId: p.strokeId,
      author: 'partner',
      color: p.color === ERASE_COLOR ? '#FFFFFF' : p.color,
      width: p.width,
      erase: p.color === ERASE_COLOR,
      points,
      done,
    };
  }

  // ── RealtimeClient ──

  subscribe<T extends RealtimeEventType>(type: T, cb: (event: RealtimeEventOf<T>) => void) {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(cb as Listener);
    this.listeners.set(type, set);
    const isCanvas = type.startsWith('canvas.');
    if (isCanvas && ++this.canvasUsers === 1) void this.ensureJoined().catch(() => {});
    return () => {
      set.delete(cb as Listener);
      if (isCanvas && --this.canvasUsers === 0) this.leaveCanvas();
    };
  }

  send(event: OutgoingEvent) {
    const socket = this.socket;
    if (!socket?.connected) return;
    switch (event.type) {
      case 'canvas.stroke': {
        const c = event.stroke;
        // 다 그은 선은 `saveStroke`가 전체 좌표로 보냄
        if (c.done) return;
        const start = this.strokeStart.get(c.strokeId) ?? Date.now();
        this.strokeStart.set(c.strokeId, start);
        socket.volatile.emit('canvas:points', {
          strokeId: c.strokeId,
          points: toApiPoints(c.points, Date.now() - start),
          color: c.erase ? ERASE_COLOR : c.color,
          width: c.width,
        });
        return;
      }
      case 'canvas.cursor':
        socket.volatile.emit('canvas:cursor', { x: event.x, y: event.y });
        return;
      case 'chat.typing':
        socket.volatile.emit('chat:typing');
        return;
      // 실행 취소·모두 지우기는 `removeStroke`·`clearStrokes`가 확인(ack)을 받으며 보냄
      case 'canvas.removed':
      case 'canvas.cleared':
        return;
    }
  }

  setPresence(p: { screen: PresenceScreen }) {
    // 서버가 아는 것은 "캔버스에 있는지"뿐이고, 그건 캔버스 구독으로 정해짐
    void p;
  }

  getPartnerPresence(): PresenceState {
    return { ...this.partnerPresence };
  }

  // ── 같이 그리기 (서버로 보내기) ──

  /** 캔버스 방에 들어가 있음을 보장. 선 저장·취소·지우기 전에 부름 */
  ensureJoined(): Promise<void> {
    const socket = this.socket;
    if (!socket)
      return Promise.reject(new ApiError(0, 'NOT_CONNECTED', '서버에 연결돼 있지 않아요'));
    this.joined ??= this.ack<Ack>('canvas:join')
      .then(() => undefined)
      .catch((e: unknown) => {
        this.joined = null;
        throw e;
      });
    return this.joined;
  }

  private leaveCanvas() {
    this.joined = null;
    if (this.socket?.connected) this.socket.volatile.emit('canvas:leave');
  }

  /** 완성된 선을 서버에 저장 (상대에게도 전달됨) */
  async saveStroke(stroke: {
    id: string;
    color: string;
    width: number;
    erase: boolean;
    points: readonly number[];
  }) {
    await this.ensureJoined();
    this.strokeStart.delete(stroke.id);
    await this.ack('canvas:stroke_end', {
      strokeId: stroke.id,
      points: toApiPoints(stroke.points),
      color: stroke.erase ? ERASE_COLOR : stroke.color,
      width: stroke.width,
    });
  }

  async undoStroke(strokeId: string) {
    await this.ensureJoined();
    await this.ack('canvas:undo', { strokeId });
  }

  async clearCanvas() {
    await this.ensureJoined();
    await this.ack('canvas:clear');
  }

  /** 확인(ack)을 기다리는 전송. 실패 응답은 ApiError로 */
  private async ack<T extends Ack>(event: string, payload?: unknown): Promise<T> {
    const socket = this.socket;
    if (!socket?.connected) throw new ApiError(0, 'NOT_CONNECTED', '서버에 연결돼 있지 않아요');
    let res: T;
    try {
      res = (await socket
        .timeout(ACK_TIMEOUT_MS)
        .emitWithAck(event, ...(payload === undefined ? [] : [payload]))) as T;
    } catch {
      throw new ApiError(0, 'ACK_TIMEOUT', '서버 응답이 없어요');
    }
    if (!res?.ok) {
      const err = res?.error;
      throw new ApiError(
        0,
        err?.code ?? 'SOCKET_ERROR',
        err?.message ?? '요청에 실패했어요',
        err?.details,
      );
    }
    return res;
  }

  // ── 내부 ──

  private emit(event: RealtimeEvent) {
    this.listeners.get(event.type)?.forEach((cb) => cb(event));
  }
}

export const remoteRealtime = new RemoteRealtimeClient();
