import type { ChatRepository } from '@/data/repositories';
import { uid } from '@/lib/id';
import type { Message } from '@/types';

import type { ApiMessage, ApiMessagePage } from './apiTypes';
import { messageTime, rememberMessageTime } from './chatCache';
import { isApiError, notSupported } from './errors';
import { api } from './http';
import { getMyId } from './identity';
import { ms, toApiMessageType, toApiSticker, toMessage } from './mappers';
import { uploadImage } from './upload';

const PAGE_SIZE = 30;

export const remoteChatRepository: ChatRepository = {
  async list({ cursor }) {
    try {
      const res = await api.get<ApiMessagePage>('/chat/messages', {
        cursor: cursor ?? undefined,
        limit: PAGE_SIZE,
      });
      res.items.forEach((m) => rememberMessageTime(m.id, ms(m.createdAt)));
      // 상대가 마지막으로 읽은 메시지의 시각. 이 페이지에 없으면 더 오래된 메시지라서 이 페이지는 모두 안 읽음
      const readUntil = res.partnerLastReadMessageId
        ? messageTime(res.partnerLastReadMessageId)
        : null;
      const myId = getMyId();
      return {
        items: res.items.map((m) => toMessage(m, myId, readUntil)),
        nextCursor: res.nextCursor,
      };
    } catch (e) {
      if (isApiError(e, 'COUPLE_NOT_FOUND')) return { items: [], nextCursor: null };
      throw e;
    }
  },

  async send(input): Promise<Message> {
    const photoKey =
      input.kind === 'image' && input.image
        ? (await uploadImage(input.image, 'PHOTO')).key
        : undefined;
    const res = await api.post<ApiMessage>('/chat/messages', {
      // 같은 값으로 다시 보내면 서버가 기존 메시지를 돌려줌 (재시도 안전)
      clientMessageId: uid(),
      type: toApiMessageType(input.kind),
      text: input.text,
      photoKey,
      drawingId: input.kind === 'drawing' ? input.drawingId : undefined,
      sticker: input.sticker ? toApiSticker(input.sticker) : undefined,
    });
    rememberMessageTime(res.id, ms(res.createdAt));
    return toMessage(res, getMyId(), null);
  },

  async markRead() {
    try {
      // 가장 최근 메시지까지 읽음 처리
      const latest = await api.get<ApiMessagePage>('/chat/messages', { limit: 1 });
      const last = latest.items[0];
      if (!last || last.id === latest.myLastReadMessageId) return;
      await api.post('/chat/read', { lastReadMessageId: last.id });
    } catch (e) {
      if (!isApiError(e, 'COUPLE_NOT_FOUND')) throw e;
    }
  },

  async react() {
    throw notSupported('메시지 반응');
  },
};
