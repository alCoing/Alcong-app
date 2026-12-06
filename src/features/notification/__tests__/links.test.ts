import { notificationHref } from '../links';

describe('알림 이동 경로', () => {
  it('정해진 화면은 그대로 연다', () => {
    expect(notificationHref({ kind: 'chat', link: '/chat' })).toBe('/chat');
    expect(notificationHref({ kind: 'drawing', link: '/drawing/history' })).toBe(
      '/drawing/history',
    );
    expect(notificationHref({ kind: 'anniversary', link: '/' })).toBe('/');
  });

  it('쿼리와 끝 빗금은 떼고 본다', () => {
    expect(notificationHref({ kind: 'topic', link: '/topic?date=2026-11-25' })).toBe('/topic');
    expect(notificationHref({ kind: 'pet', link: '/pet/' })).toBe('/pet');
  });

  it('모르는 경로나 빈 경로는 종류별 기본 화면으로', () => {
    expect(notificationHref({ kind: 'chat', link: 'https://evil.example' })).toBe('/chat');
    expect(notificationHref({ kind: 'drawingNow', link: '' })).toBe('/drawing');
    expect(notificationHref({ kind: 'couple', link: '/dev/catalog' })).toBe('/settings');
  });
});
