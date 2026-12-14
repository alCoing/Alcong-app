import { getSocialToken } from '../socialAuth';

describe('getSocialToken', () => {
  const original = process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
    else process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN = original;
  });

  it('애플·구글은 아직 준비 중 오류', async () => {
    delete process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
    await expect(getSocialToken('apple')).rejects.toMatchObject({
      code: 'SOCIAL_LOGIN_NOT_READY',
    });
    await expect(getSocialToken('google')).rejects.toMatchObject({
      code: 'SOCIAL_LOGIN_NOT_READY',
    });
  });

  it('개발용 토큰이 있으면 그대로 쓴다', async () => {
    process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN = 'dev-token';
    await expect(getSocialToken('kakao')).resolves.toBe('dev-token');
  });
});
