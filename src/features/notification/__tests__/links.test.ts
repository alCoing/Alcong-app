import { notificationHref } from '../links';

describe('알림 이동 경로', () => {
  it('정해진 화면은 그대로 연다', () => {
    expect(notificationHref({ kind: 'chat', link: '/chat' })).toBe('/chat');
    expect(notificationHref({ kind: 'anniversary', link: '/' })).toBe('/');
  });

  it('쿼리와 끝 빗금은 떼고 본다', () => {
    expect(notificationHref({ kind: 'chat', link: '/chat?from=push' })).toBe('/chat');
    expect(notificationHref({ kind: 'chat', link: '/chat/' })).toBe('/chat');
  });

  it('없어진 화면 경로(주제, 그림, 펫)는 종류별 기본 화면으로', () => {
    expect(notificationHref({ kind: 'chat', link: '/topic' })).toBe('/chat');
    expect(notificationHref({ kind: 'anniversary', link: '/pet' })).toBe('/');
    expect(notificationHref({ kind: 'couple', link: '/drawing/history' })).toBe('/settings');
  });

  it('모르는 경로나 빈 경로는 종류별 기본 화면으로', () => {
    expect(notificationHref({ kind: 'chat', link: 'https://evil.example' })).toBe('/chat');
    expect(notificationHref({ kind: 'chat', link: '' })).toBe('/chat');
    expect(notificationHref({ kind: 'couple', link: '/dev/catalog' })).toBe('/settings');
  });
});
