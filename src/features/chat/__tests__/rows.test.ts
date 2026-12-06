import { MINUTE } from '@/lib/clock';
import type { Message, Who } from '@/types';

import { buildChatRows, type PendingMessage } from '../rows';

const at = (y: number, mo: number, d: number, h: number, mi = 0) =>
  new Date(y, mo - 1, d, h, mi).getTime();

let seq = 0;
const msg = (author: Who, createdAt: number, readAt: number | null = null): Message => ({
  id: `m${++seq}`,
  author,
  kind: 'text',
  text: 'hi',
  createdAt,
  readAt,
  reactions: {},
});

const summarize = (rows: ReturnType<typeof buildChatRows>) =>
  rows.map((r) =>
    r.type === 'date'
      ? `date:${r.date}`
      : `${r.message.author}${r.showAvatar ? '+avatar' : ''}${r.showTime ? '+time' : ''}${r.pending ? `+${r.pending.status}` : ''}`,
  );

describe('buildChatRows', () => {
  it('날짜가 바뀌는 곳과 맨 위에 날짜 줄을 넣는다 (최신이 0번)', () => {
    const rows = buildChatRows(
      [
        msg('partner', at(2026, 11, 24, 19, 47)),
        msg('partner', at(2026, 11, 23, 21, 6)),
        msg('me', at(2026, 11, 23, 20, 59)),
      ],
      [],
      false,
    );
    expect(summarize(rows)).toEqual([
      'partner+avatar+time',
      'date:2026-11-24',
      'partner+avatar+time',
      'me+time',
      'date:2026-11-23',
    ]);
  });

  it('이전 메시지가 더 있으면 맨 위 날짜 줄은 아직 넣지 않는다', () => {
    const rows = buildChatRows([msg('me', at(2026, 11, 23, 20, 0))], [], true);
    expect(summarize(rows)).toEqual(['me+time']);
  });

  it('같은 사람이 같은 분에 이어 보내면 시각은 마지막에만, 프로필은 첫 메시지에만', () => {
    const t = at(2026, 11, 24, 9, 0);
    const rows = buildChatRows(
      [msg('partner', t + 30_000), msg('partner', t + 10_000), msg('partner', t - 5 * MINUTE)],
      [],
      false,
    );
    expect(summarize(rows)).toEqual([
      'partner+time',
      'partner',
      'partner+avatar+time',
      'date:2026-11-24',
    ]);
  });

  it('보내는 중인 메시지는 서버 메시지보다 아래(최신)에 시간순으로', () => {
    const t = at(2026, 11, 24, 9, 0);
    const pending: PendingMessage[] = [
      {
        tempId: 'b',
        input: { kind: 'text', text: '둘' },
        createdAt: t + 2 * MINUTE,
        status: 'failed',
      },
      {
        tempId: 'a',
        input: { kind: 'text', text: '하나' },
        createdAt: t + MINUTE,
        status: 'sending',
      },
    ];
    const rows = buildChatRows([msg('partner', t)], pending, false);
    expect(rows.map((r) => r.key)).toEqual([
      'b',
      'a',
      expect.stringMatching(/^m/),
      'date-2026-11-24',
    ]);
    expect(summarize(rows).slice(0, 2)).toEqual(['me+time+failed', 'me+time+sending']);
  });
});
