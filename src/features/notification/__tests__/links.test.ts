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

  it('새 종류의 화면을 연다', () => {
    expect(notificationHref({ kind: 'dateStart', link: '/' })).toBe('/');
    expect(notificationHref({ kind: 'dateSummary', link: '/date/abc-1' })).toBe('/date/abc-1');
    expect(notificationHref({ kind: 'dateStart', link: '/date/active' })).toBe('/date/active');
    expect(notificationHref({ kind: 'notebook', link: '/notebook?page=p1&x=1' })).toBe(
      '/notebook?page=p1',
    );
    expect(notificationHref({ kind: 'notebook', link: '/notebook' })).toBe('/notebook');
  });

  it('새 종류도 경로가 없거나 이상하면 종류별 기본 화면으로', () => {
    expect(notificationHref({ kind: 'dateStart', link: '' })).toBe('/');
    expect(notificationHref({ kind: 'dateSummary', link: '' })).toBe('/records');
    expect(notificationHref({ kind: 'notebook', link: '' })).toBe('/notebook');
    expect(notificationHref({ kind: 'dateSummary', link: '/date/summary' })).toBe('/records');
    expect(notificationHref({ kind: 'dateSummary', link: '/date/a/b' })).toBe('/records');
    expect(notificationHref({ kind: 'notebook', link: '/notebook?page=../x' })).toBe('/notebook');
  });

  it('모르는 경로나 빈 경로는 종류별 기본 화면으로', () => {
    expect(notificationHref({ kind: 'chat', link: 'https://evil.example' })).toBe('/chat');
    expect(notificationHref({ kind: 'chat', link: '' })).toBe('/chat');
    expect(notificationHref({ kind: 'couple', link: '/dev/catalog' })).toBe('/settings');
  });
});
