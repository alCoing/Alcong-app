import { api, onSessionExpired } from '../http';
import { clearTokens, loadTokens, saveTokens } from '../tokens';

// jest.mock은 import보다 먼저 실행되도록 끌어올려짐
jest.mock('expo-secure-store', () => {
  let stored: string | null = null;
  return {
    getItemAsync: jest.fn(async () => stored),
    setItemAsync: jest.fn(async (_k: string, v: string) => {
      stored = v;
    }),
    deleteItemAsync: jest.fn(async () => {
      stored = null;
    }),
  };
});

const json = (status: number, body: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  }) as Response;

const fresh = (n: number) => ({
  accessToken: `a${n}`,
  refreshToken: `r${n}`,
  accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
});

let fetchMock: jest.Mock;

beforeEach(async () => {
  fetchMock = jest.fn();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  await saveTokens({ accessToken: 'a0', refreshToken: 'r0', expiresAt: Date.now() + 15 * 60_000 });
});

afterEach(() => clearTokens());

describe('http', () => {
  it('인증 헤더를 붙이고 오류를 서버 코드로 던진다', async () => {
    fetchMock.mockResolvedValueOnce(
      json(404, { error: { code: 'COUPLE_NOT_FOUND', message: 'x', details: {} } }),
    );
    await expect(api.get('/couple')).rejects.toMatchObject({
      status: 404,
      code: 'COUPLE_NOT_FOUND',
    });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer a0');
  });

  it('401이면 토큰을 갱신해서 한 번 다시 보낸다', async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: '' } }))
      .mockResolvedValueOnce(json(200, fresh(1)))
      .mockResolvedValueOnce(json(200, { ok: 1 }));
    await expect(api.get('/me')).resolves.toEqual({ ok: 1 });
    expect(fetchMock.mock.calls[1][0]).toContain('/auth/refresh');
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer a1');
    expect((await loadTokens())?.refreshToken).toBe('r1');
  });

  it('동시에 401이 나도 갱신은 한 번만 한다', async () => {
    let refreshes = 0;
    fetchMock.mockImplementation(async (url: string, init: { headers: Record<string, string> }) => {
      if (url.includes('/auth/refresh')) {
        refreshes += 1;
        return json(200, fresh(1));
      }
      return init.headers.Authorization === 'Bearer a1'
        ? json(200, { ok: 1 })
        : json(401, { error: { code: 'UNAUTHORIZED', message: '' } });
    });
    await Promise.all([api.get('/a'), api.get('/b'), api.get('/c')]);
    expect(refreshes).toBe(1);
  });

  it('갱신이 거절되면 토큰을 지우고 알린다', async () => {
    const expired = jest.fn();
    const off = onSessionExpired(expired);
    fetchMock
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: '' } }))
      .mockResolvedValueOnce(json(401, { error: { code: 'INVALID_REFRESH_TOKEN', message: '' } }));
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(await loadTokens()).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
    off();
  });

  it('인터넷이 안 되면 NETWORK_ERROR', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(api.get('/me')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('204는 빈 값', async () => {
    fetchMock.mockResolvedValueOnce(json(204, undefined));
    await expect(api.delete('/couple')).resolves.toBeUndefined();
  });
});
