import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { MINUTE } from '@/lib/clock';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

describe('목업 커플 연결', () => {
  beforeEach(async () => {
    await repo.auth.signIn('kakao');
  });

  it('로그인 전에는 코드를 만들 수 없다', async () => {
    await repo.auth.signOut();
    await expect(repo.couple.createInvite()).rejects.toThrow('로그인');
  });

  it('내 코드는 6자리이고 24시간 동안 같은 코드를 준다', async () => {
    const a = await repo.couple.createInvite();
    const b = await repo.couple.createInvite();
    expect(a.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(b.code).toBe(a.code);
    expect(a.expiresAt - Date.now()).toBe(24 * 60 * MINUTE);
  });

  it('테스트 코드: 성공, 만료, 이미 사용됨, 없는 코드', async () => {
    expect(await repo.couple.enterCode('XPRD24')).toMatchObject({
      ok: false,
      error: 'expired',
      failCount: 1,
    });
    expect(await repo.couple.enterCode('USED88')).toMatchObject({
      ok: false,
      error: 'used',
      failCount: 2,
    });
    expect(await repo.couple.enterCode('ZZZZZZ')).toMatchObject({
      ok: false,
      error: 'invalid',
      failCount: 3,
    });
    expect(await repo.couple.enterCode('k7m2qp')).toEqual({ ok: true });

    const couple = await repo.couple.getMyCouple();
    expect(couple).toMatchObject({ setupDone: false, startedAt: null, partner: { name: '준호' } });
  });

  it('내가 만든 코드는 입력할 수 없고, 틀린 횟수에 넣지 않는다', async () => {
    const { code } = await repo.couple.createInvite();
    expect(await repo.couple.enterCode(code)).toMatchObject({
      ok: false,
      error: 'self',
      failCount: 0,
    });
  });

  it('5번 틀리면 1분 동안 잠긴다', async () => {
    for (let i = 0; i < 4; i++) await repo.couple.enterCode('ZZZZZZ');
    const fifth = await repo.couple.enterCode('ZZZZZZ');
    expect(fifth).toMatchObject({ ok: false, error: 'locked', failCount: 0 });
    expect(fifth.ok === false && fifth.lockedUntil).toBe(Date.now() + MINUTE);

    expect(await repo.couple.enterCode('K7M2QP')).toMatchObject({ ok: false, error: 'locked' });
    await mockDevtools.advanceTime(MINUTE);
    expect(await repo.couple.enterCode('K7M2QP')).toEqual({ ok: true });
  });

  it('사귄 날짜를 넣으면 정보 입력이 끝나고, 애칭은 다듬어서 저장한다', async () => {
    await repo.couple.enterCode('K7M2QP');
    const couple = await repo.couple.updateInfo({
      startedAt: '2026-09-01',
      partnerNickname: '  우리 자기야 사랑해요 진짜  ',
    });
    expect(couple.setupDone).toBe(true);
    expect(couple.partnerNickname).toBe('우리 자기야 사랑해');

    const cleared = await repo.couple.updateInfo({ partnerNickname: '   ' });
    expect(cleared.partnerNickname).toBeNull();
  });

  it('사귄 날짜는 오늘까지의 실제 날짜만 받는다', async () => {
    await repo.couple.enterCode('K7M2QP');
    for (const bad of ['2026-12-07', '2026-02-30', '2026-9-1', '']) {
      await expect(repo.couple.updateInfo({ startedAt: bad })).rejects.toThrow('사귄 날짜');
    }
    expect((await repo.couple.updateInfo({ startedAt: '2026-12-06' })).startedAt).toBe(
      '2026-12-06',
    );
    expect((await repo.couple.getMyCouple())?.setupDone).toBe(true);
  });

  it('상대가 내 코드를 입력하면 연결된다 (개발자 패널)', async () => {
    await mockDevtools.partner.acceptInvite();
    expect(await repo.couple.getMyCouple()).not.toBeNull();
  });

  it('연결을 해제하면 커플 데이터가 사라진다', async () => {
    await mockDevtools.startSample();
    await repo.couple.disconnect();
    expect(await repo.couple.getMyCouple()).toBeNull();
    expect(await repo.pet.getPet()).toBeNull();
    expect((await repo.chat.list({})).items).toEqual([]);
  });
});
