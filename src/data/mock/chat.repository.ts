import type { ChatRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import type { Message } from '@/types';

import { mutateDb, readDb } from './db';
import { hasCouple, MockServerError, paginate, requireCouple } from './guards';
import { uid } from './id';
import { scheduleAutoReply } from './partner';
import { gainChatExp } from './rules';

const PAGE_SIZE = 30;

export const mockChatRepository: ChatRepository = {
  list: ({ cursor }) =>
    readDb((db) => {
      if (!hasCouple(db)) return { items: [], nextCursor: null };
      const items = [...db.messages].sort((a, b) => b.createdAt - a.createdAt);
      return paginate(items, cursor, PAGE_SIZE);
    }),

  async send(input) {
    const message = await mutateDb((db) => {
      requireCouple(db);
      const m: Message = {
        ...input,
        id: uid(),
        author: 'me',
        createdAt: now(),
        readAt: null,
        reactions: {},
      };
      db.messages.push(m);
      gainChatExp(db, 'me');
      return m;
    });
    scheduleAutoReply();
    return message;
  },

  markRead: () =>
    mutateDb((db) => {
      if (!hasCouple(db)) return;
      const t = now();
      db.messages.forEach((m) => {
        if (m.author === 'partner' && !m.readAt) m.readAt = t;
      });
    }),

  react: (messageId, emoji) =>
    mutateDb((db) => {
      requireCouple(db);
      const m = db.messages.find((x) => x.id === messageId);
      if (!m) throw new MockServerError('notFound', '메시지를 찾을 수 없어요');
      if (emoji) m.reactions.me = emoji;
      else delete m.reactions.me;
      return m;
    }),
};
