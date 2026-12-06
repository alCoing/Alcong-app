import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { DAY } from '@/lib/clock';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

describe('목업 오늘의 주제', () => {
  beforeEach(async () => {
    await mockDevtools.startSample();
  });

  it('샘플 커플은 🔥5일, 오늘은 아직 둘 다 안 그림', async () => {
    const today = await repo.topic.getToday();
    expect(today?.streak).toBe(5);
    expect(today?.week).toHaveLength(7);
    expect(today?.week.map((d) => d.status)).toEqual([
      'mine',
      'both',
      'both',
      'both',
      'both',
      'both',
      'none',
    ]);
    expect(today?.topic).toMatchObject({
      date: '2026-12-06',
      mine: null,
      partner: null,
      revealed: false,
    });
    expect(today?.topic.deadline).toBe(new Date(2026, 11, 7).getTime());
  });

  it('상대 그림은 둘 다 제출하기 전에는 내려주지 않는다', async () => {
    await mockDevtools.partner.submitTopic();
    const waiting = (await repo.topic.getToday())!.topic;
    expect(waiting.partner).toMatchObject({ image: null });
    expect(waiting.revealed).toBe(false);

    const mine = await repo.topic.submit('file://mine.png');
    expect(mine.revealed).toBe(true);
    expect(mine.partner?.image).toMatch(/^data:image\/svg\+xml/);
  });

  it('둘 다 완료하면 연속 일수와 경험치가 오르고 그림 기록에 남는다', async () => {
    const before = (await repo.drawing.list({})).items.length;
    await repo.topic.submit('file://mine.png');
    await mockDevtools.partner.submitTopic();

    const today = await repo.topic.getToday();
    expect(today?.streak).toBe(6);
    // 같은 날 둘 다 활동 +10, 둘 다 완료 +30, 연속 6일 보너스 +25 → 260 + 65
    const pet = await repo.pet.getPet();
    expect([pet?.level, pet?.exp]).toEqual([4, 25]);
    expect((await repo.drawing.list({})).items.length).toBe(before + 2);
  });

  it('제출한 뒤에는 다시 낼 수 없다', async () => {
    await repo.topic.submit('file://mine.png');
    await expect(repo.topic.submit('file://again.png')).rejects.toThrow('이미 제출');
  });

  it('하루가 지나면 새 주제로 바뀌고, 어제 놓쳤으면 연속이 끊긴다', async () => {
    const first = (await repo.topic.getToday())!.topic;
    await mockDevtools.advanceTime(DAY);
    const next = await repo.topic.getToday();
    expect(next?.topic.date).toBe('2026-12-07');
    expect(next?.topic.title).not.toBe(first.title);
    expect(next?.streak).toBe(0);
  });

  it('하루가 지나면 주제 도착 알림이 생긴다', async () => {
    await mockDevtools.advanceTime(DAY);
    const list = await repo.notification.list();
    expect(list.find((n) => n.kind === 'topic')).toMatchObject({
      title: '오늘의 주제가 도착했어요',
      read: false,
    });
    // 하루 동안 배고픔이 35 → 100이 되어 배고픔 알림도 생김
    expect(list.find((n) => n.kind === 'pet')?.title).toBe('콩떡이 배고파요');
  });

  it('한 달 기록과 날짜별 조회', async () => {
    const month = await repo.topic.getMonth('2026-11');
    expect(month.map((d) => d.date)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
    expect((await repo.topic.getByDate('2026-11-29'))?.revealed).toBe(true);
    // 6일 전은 나만 그린 날: 상대 그림은 공개 안 됨
    const missed = await repo.topic.getByDate('2026-11-30');
    expect(missed).toMatchObject({ revealed: false, partner: null });
    expect(await repo.topic.getByDate('2025-01-01')).toBeNull();
  });

  it('마감이 지나면 한 명만 낸 그림도 기록에 보인다', async () => {
    await mockDevtools.partner.submitTopic();
    expect((await repo.topic.getByDate('2026-12-06'))?.partner?.image).toBeNull();

    await mockDevtools.advanceTime(DAY);
    const past = await repo.topic.getByDate('2026-12-06');
    expect(past).toMatchObject({ revealed: false, mine: null });
    expect(past?.partner?.image).toMatch(/^data:image\/svg\+xml/);
  });

  it('콕 찌르기는 10분에 한 번', async () => {
    expect(await repo.topic.poke()).toEqual({ ok: true });
    expect((await repo.topic.poke()).ok).toBe(false);

    await mockDevtools.advanceTime(10 * 60 * 1000);
    expect(await repo.topic.poke()).toEqual({ ok: true });
  });
});
