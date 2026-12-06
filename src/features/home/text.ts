import { findSticker } from '@/features/chat/stickers';
import type { Message } from '@/types';

/** 홈 채팅 미리보기 한 줄 ("사진을 보냈어요" 등) */
export function lastMessageText(m: Pick<Message, 'author' | 'kind' | 'text' | 'sticker'>): string {
  const prefix = m.author === 'me' ? '나: ' : '';
  switch (m.kind) {
    case 'image':
      return `${prefix}사진을 보냈어요`;
    case 'drawing':
      return `${prefix}그림을 보냈어요`;
    case 'sticker': {
      const s = findSticker(m.sticker);
      return `${prefix}${s ? `'${s.label}' 스티커` : '스티커'}를 보냈어요`;
    }
    default:
      return `${prefix}${(m.text ?? '').replace(/\s+/g, ' ').trim()}`;
  }
}
