import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { HOUR } from '@/lib/clock';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

describe('목업 펫', () => {
  beforeEach(async () => {
    await mockDevtools.startSample();
  });

  it('샘플 커플은 Figma 홈과 같은 상태로 시작한다', async () => {
    expect(await repo.pet.getPet()).toEqual({
      name: '콩떡',
      hatched: true,
      species: 'alcong',
      stage: 'baby',
      hunger: 35,
      affection: 62,
      level: 3,
      exp: 60,
      expToNext: 100,
      careLeft: { feed: 3, pat: 5 },
    });
  });

  it('배고픔은 시간당 4씩 늘고 100에서 멈춘다', async () => {
    await mockDevtools.advanceTime(6 * HOUR);
    expect((await repo.pet.getPet())?.hunger).toBe(59);
    await mockDevtools.advanceTime(24 * HOUR);
    expect((await repo.pet.getPet())?.hunger).toBe(100);
  });

  it('밥은 하루 3번, 배고픔 -25 (0 아래로 안 내려감)', async () => {
    for (let i = 0; i < 3; i++) expect((await repo.pet.feed()).ok).toBe(true);
    expect(await repo.pet.feed()).toEqual({ ok: false, error: 'limit' });
    const pet = await repo.pet.getPet();
    expect(pet?.hunger).toBe(0);
    expect(pet?.careLeft.feed).toBe(0);
  });

  it('다음 날이 되면 돌보기 횟수가 다시 찬다', async () => {
    for (let i = 0; i < 3; i++) await repo.pet.feed();
    await mockDevtools.advanceTime(24 * HOUR);
    expect((await repo.pet.getPet())?.careLeft.feed).toBe(3);
  });

  it('쓰다듬기는 애정도 +8, 하루 5번', async () => {
    const first = await repo.pet.pat();
    expect(first.ok && first.pet.affection).toBe(70);
    for (let i = 0; i < 4; i++) await repo.pet.pat();
    expect(await repo.pet.pat()).toEqual({ ok: false, error: 'limit' });
    expect((await repo.pet.getPet())?.affection).toBe(100);
  });

  it('하루에 얻는 경험치는 150까지', async () => {
    for (let i = 0; i < 40; i++) await repo.drawing.send('file://drawing.png');
    expect(await repo.pet.getExpToday()).toEqual({ gained: 150, cap: 150 });
    expect((await repo.pet.getPet())?.level).toBe(5);
    expect((await repo.pet.getPet())?.stage).toBe('adult');
  });

  it('레벨에 맞는 가구만 놓을 수 있다', async () => {
    const items = await repo.pet.getRoomItems();
    expect(items.find((i) => i.id === 'sofa')?.unlocked).toBe(true);
    expect(items.find((i) => i.id === 'window')?.unlocked).toBe(false);
    await expect(repo.pet.toggleRoomItem('window')).rejects.toThrow();
    const after = await repo.pet.toggleRoomItem('sofa');
    expect(after.find((i) => i.id === 'sofa')?.placed).toBe(true);
  });
});

describe('목업 펫 받기', () => {
  it('알을 부화하면 종류가 정해지고, 이름은 8자까지', async () => {
    await repo.auth.signIn('apple');
    await repo.couple.enterCode('K7M2QP');
    expect((await repo.pet.getPet())?.stage).toBe('egg');
    await expect(repo.pet.name('콩떡')).rejects.toThrow();

    const hatched = await repo.pet.hatch();
    expect(hatched.stage).toBe('baby');
    expect(['alcong', 'dalcong', 'kongkong']).toContain(hatched.species);

    expect((await repo.pet.name('  아주아주긴펫이름이에요  ')).name).toBe('아주아주긴펫이름');
  });
});
