import { getSocialToken } from '../socialAuth';

describe('getSocialToken', () => {
  const original = process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
    else process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN = original;
  });

  it('개발용 토큰이 있으면 그대로 쓴다', async () => {
    process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN = 'dev-token';
    await expect(getSocialToken('kakao')).resolves.toBe('dev-token');
  });

  describe('애플', () => {
    const apple = {
      isAvailableAsync: jest.fn(),
      signInAsync: jest.fn(),
      AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
    };
    beforeEach(() => {
      delete process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
      apple.isAvailableAsync.mockReset().mockResolvedValue(true);
      apple.signInAsync.mockReset();
    });

    it('identity token을 돌려준다', async () => {
      jest.doMock('expo-apple-authentication', () => apple, { virtual: true });
      apple.signInAsync.mockResolvedValue({ identityToken: 'id-token' });
      await expect(getSocialToken('apple')).resolves.toBe('id-token');
    });

    it('사용자가 닫으면 취소 오류', async () => {
      jest.doMock('expo-apple-authentication', () => apple, { virtual: true });
      apple.signInAsync.mockRejectedValue(new Error('ERR_REQUEST_CANCELED'));
      await expect(getSocialToken('apple')).rejects.toMatchObject({
        code: 'SOCIAL_LOGIN_CANCELED',
      });
    });

    it('쓸 수 없는 기기면 준비 안 됨 오류', async () => {
      jest.doMock('expo-apple-authentication', () => apple, { virtual: true });
      apple.isAvailableAsync.mockResolvedValue(false);
      await expect(getSocialToken('apple')).rejects.toMatchObject({
        code: 'SOCIAL_LOGIN_NOT_READY',
      });
    });
  });
});
