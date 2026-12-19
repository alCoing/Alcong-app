import { pushTarget } from '../target';

describe('pushTarget', () => {
  it('알림 종류로 화면을 정한다', () => {
    expect(pushTarget({ type: 'CHAT_MESSAGE', deeplink: 'alcong://chat' })).toBe('/chat');
    expect(pushTarget({ type: 'ANNIVERSARY' })).toBe('/');
  });

  it('지워진 기능이나 모르는 종류의 푸시는 홈으로 보낸다', () => {
    expect(pushTarget({ type: 'DRAWING_RECEIVED' })).toBe('/');
    expect(pushTarget({ type: 'TOPIC_ARRIVED' })).toBe('/');
    expect(pushTarget({ type: 'PARTNER_DRAWING' })).toBe('/');
    expect(pushTarget({ type: 'PET_HUNGRY' })).toBe('/');
    expect(pushTarget({ type: 'SOMETHING_NEW' })).toBe('/');
  });

  it('데이터가 없거나 이상하면 이동하지 않는다', () => {
    expect(pushTarget(undefined)).toBeNull();
    expect(pushTarget(null)).toBeNull();
    expect(pushTarget('chat')).toBeNull();
    expect(pushTarget({})).toBeNull();
    expect(pushTarget({ type: 3 })).toBeNull();
    expect(pushTarget({ type: '' })).toBeNull();
  });
});
