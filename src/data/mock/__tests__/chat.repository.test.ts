import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { mockRealtime } from '@/data/mock/realtime';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

describe('목업 채팅', () => {
  beforeEach(async () => {
    await mockDevtools.startSample();
  });

  it('최신순으로 30개씩 나눠 준다', async () => {
    const first = await repo.chat.list({});
    expect(first.items).toHaveLength(30);
    expect(first.items[0].text).toBe('오늘 주제 재밌다 ㅋㅋ');
    expect(first.nextCursor).toBe('30');
    const second = await repo.chat.list({ cursor: first.nextCursor });
    expect(second.items[0].createdAt).toBeLessThanOrEqual(first.items[29].createdAt);
  });

  it('보내면 상대가 읽고 답장한다', async () => {
    const events: string[] = [];
    const off = [
      mockRealtime.subscribe('message.read', (e) => events.push(e.type)),
      mockRealtime.subscribe('message.new', (e) => events.push(e.type)),
    ];

    const sent = await repo.chat.send({ kind: 'text', text: '뭐 해?' });
    expect(sent).toMatchObject({ author: 'me', readAt: null });

    await jest.advanceTimersByTimeAsync(3300);
    const [reply, mine] = (await repo.chat.list({})).items;
    expect(reply.author).toBe('partner');
    expect(mine.id).toBe(sent.id);
    expect(mine.readAt).not.toBeNull();
    expect(events).toEqual(['message.read', 'message.new']);
    off.forEach((f) => f());
  });

  it('상대가 오프라인이면 답장하지 않는다', async () => {
    mockDevtools.partner.setOnline(false);
    await repo.chat.send({ kind: 'text', text: '자?' });
    await jest.advanceTimersByTimeAsync(5000);
    expect((await repo.chat.list({})).items[0].author).toBe('me');
  });

  it('읽음 처리와 반응', async () => {
    await repo.chat.markRead();
    const [latest] = (await repo.chat.list({})).items;
    expect(latest.readAt).not.toBeNull();

    expect((await repo.chat.react(latest.id, '❤️')).reactions).toEqual({ me: '❤️' });
    expect((await repo.chat.react(latest.id, null)).reactions).toEqual({});
  });

  it('채팅 경험치는 하루 5번까지만', async () => {
    mockDevtools.partner.setOnline(false);
    for (let i = 0; i < 7; i++) await repo.chat.send({ kind: 'text', text: `${i}` });
    expect(await repo.pet.getExpToday()).toEqual({ gained: 10, cap: 150 });
  });
});
