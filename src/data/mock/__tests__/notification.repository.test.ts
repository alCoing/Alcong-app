import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { mockRealtime } from '@/data/mock/realtime';
import { notificationHref } from '@/features/notification/links';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

describe('목업 데이트·수첩 알림', () => {
  beforeEach(async () => {
    await mockDevtools.startSample();
  });

  const latest = async () => (await repo.notification.list())[0];

  it('상대가 데이트를 시작하면 알림이 오고 홈(합류하기)으로 간다', async () => {
    const events: string[] = [];
    const off = mockRealtime.subscribe('notification.new', (e) => events.push(e.notification.kind));
    await mockDevtools.partner.startDate();
    const n = await latest();
    expect(n.kind).toBe('dateStart');
    expect(notificationHref(n)).toBe('/');
    expect(events).toEqual(['dateStart']);
    off();
  });

  it('상대가 데이트를 끝내면 요약 알림이 와서 그 데이트의 타임라인으로 간다', async () => {
    await mockDevtools.partner.startDate();
    const active = await repo.date.getActive();
    await mockDevtools.partner.endDate();
    const n = await latest();
    expect(n.kind).toBe('dateSummary');
    expect(notificationHref(n)).toBe(`/date/${active!.id}`);
  });

  it('내가 데이트를 끝내도 요약 알림이 온다', async () => {
    const s = await repo.date.start();
    await repo.date.end(s.id);
    const n = await latest();
    expect(n.kind).toBe('dateSummary');
    expect(n.link).toBe(`/date/${s.id}`);
  });

  it('상대가 수첩에 남기면 그 페이지로 가는 알림이 온다', async () => {
    await mockDevtools.partner.writeNote();
    const n = await latest();
    expect(n.kind).toBe('notebook');
    expect(String(notificationHref(n))).toMatch(/^\/notebook\?page=[\w-]+$/);
  });

  it('설정에서 끈 종류는 알림을 만들지 않는다', async () => {
    await repo.notification.updateSettings({
      enabled: {
        chat: true,
        anniversary: true,
        couple: true,
        dateStart: false,
        dateSummary: true,
        notebook: true,
      },
    });
    const before = (await repo.notification.list()).length;
    await mockDevtools.partner.startDate();
    expect((await repo.notification.list()).length).toBe(before);
  });
});
