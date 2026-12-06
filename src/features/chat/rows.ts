import { MINUTE } from '@/lib/clock';
import { dateKey } from '@/lib/date';
import type { DateKey, Message, SendMessageInput, Timestamp } from '@/types';

/** 아직 서버에 저장되지 않은 내 메시지 (보내는 중, 실패) */
export interface PendingMessage {
  tempId: string;
  input: SendMessageInput;
  createdAt: Timestamp;
  status: 'sending' | 'failed';
}

export type ChatRow =
  | {
      type: 'message';
      key: string;
      message: Message;
      /** 보내는 중/실패한 내 메시지면 그 상태 */
      pending?: PendingMessage;
      /** 상대 프로필을 보여 줄지 (상대가 이어서 보낸 첫 메시지) */
      showAvatar: boolean;
      /** 시각을 보여 줄지 (같은 사람이 같은 분에 보낸 마지막 메시지) */
      showTime: boolean;
    }
  | { type: 'date'; key: string; date: DateKey };

const sameMinute = (a: Timestamp, b: Timestamp) =>
  Math.floor(a / MINUTE) === Math.floor(b / MINUTE);

export function pendingToMessage(p: PendingMessage): Message {
  return {
    ...p.input,
    id: p.tempId,
    author: 'me',
    createdAt: p.createdAt,
    readAt: null,
    reactions: {},
  };
}

/**
 * 뒤집힌 목록(맨 아래가 최신)에 넣을 줄. 0번이 가장 최신입니다.
 * 날짜가 바뀌는 곳마다 날짜 줄을 넣고, 더 불러올 이전 메시지가 없으면 맨 위에도 넣습니다.
 *
 * @param messages 서버 메시지 (최신순)
 * @param pending 보내는 중/실패한 내 메시지 (순서 무관)
 */
export function buildChatRows(
  messages: readonly Message[],
  pending: readonly PendingMessage[],
  hasOlder: boolean,
): ChatRow[] {
  const pendingById = new Map(pending.map((p) => [p.tempId, p]));
  const all = [
    ...[...pending].sort((a, b) => b.createdAt - a.createdAt).map(pendingToMessage),
    ...messages,
  ];

  const rows: ChatRow[] = [];
  all.forEach((m, i) => {
    const newer = all[i - 1];
    const older = all[i + 1];
    const day = dateKey(m.createdAt);
    const olderDay = older ? dateKey(older.createdAt) : null;
    const newerDay = newer ? dateKey(newer.createdAt) : null;

    const continuesOlder = !!older && older.author === m.author && olderDay === day;
    const continuesNewer =
      !!newer && newer.author === m.author && sameMinute(newer.createdAt, m.createdAt);

    rows.push({
      type: 'message',
      key: m.id,
      message: m,
      pending: pendingById.get(m.id),
      showAvatar: m.author === 'partner' && !continuesOlder,
      showTime: !continuesNewer || newerDay !== day,
    });
    if ((older && olderDay !== day) || (!older && !hasOlder)) {
      rows.push({ type: 'date', key: `date-${day}`, date: day });
    }
  });
  return rows;
}
