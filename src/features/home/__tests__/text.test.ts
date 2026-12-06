import { lastMessageText } from '../text';

describe('채팅 미리보기', () => {
  it('글은 한 줄로 줄이고 내가 보낸 건 표시한다', () => {
    expect(lastMessageText({ author: 'partner', kind: 'text', text: '안녕\n뭐해' })).toBe(
      '안녕 뭐해',
    );
    expect(lastMessageText({ author: 'me', kind: 'text', text: '응' })).toBe('나: 응');
  });

  it('사진·그림·스티커는 설명으로 보여 준다', () => {
    expect(lastMessageText({ author: 'partner', kind: 'image' })).toBe('사진을 보냈어요');
    expect(lastMessageText({ author: 'me', kind: 'drawing' })).toBe('나: 그림을 보냈어요');
    expect(lastMessageText({ author: 'partner', kind: 'sticker', sticker: 'love' })).toBe(
      "'사랑해' 스티커를 보냈어요",
    );
  });
});
