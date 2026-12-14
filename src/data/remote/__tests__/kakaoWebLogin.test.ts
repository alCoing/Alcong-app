import {
  buildAuthorizeUrl,
  buildTalkAuthorizeUrl,
  parseRedirect,
  redirectUri,
  toBase64Url,
} from '../kakaoWebLogin';

describe('kakaoWebLogin', () => {
  it('리다이렉트 주소는 kakao{앱 키}://oauth', () => {
    expect(redirectUri('abc')).toBe('kakaoabc://oauth');
  });

  it('인가 요청 주소에 PKCE와 번들 ID 정보가 들어간다', () => {
    const url = new URL(
      buildAuthorizeUrl({ appKey: 'abc', codeChallenge: 'chal', osVersion: '18.0' }),
    );
    expect(url.origin + url.pathname).toBe('https://kauth.kakao.com/oauth/authorize');
    expect(url.searchParams.get('client_id')).toBe('abc');
    expect(url.searchParams.get('redirect_uri')).toBe('kakaoabc://oauth');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('code_challenge')).toBe('chal');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('ka')).toContain('origin/com.alcong.app');
  });

  it('돌아온 주소에서 코드를 꺼낸다', () => {
    expect(parseRedirect('kakaoabc://oauth?code=A%2FB&state=x')).toEqual({
      code: 'A/B',
      error: undefined,
    });
  });

  it('사용자가 거절하면 오류를 꺼낸다', () => {
    expect(parseRedirect('kakaoabc://oauth?error=access_denied&error_description=x')).toEqual({
      code: undefined,
      error: 'access_denied',
    });
  });

  it('코드가 없는 주소는 빈 값', () => {
    expect(parseRedirect('kakaoabc://oauth')).toEqual({ code: undefined, error: undefined });
  });

  it('base64를 base64url로 바꾼다', () => {
    expect(toBase64Url('a+b/c==')).toBe('a-b_c');
  });
});

describe('카카오톡 앱 로그인 주소', () => {
  it('kakaokompassauth로 열리고 PKCE가 params에 들어간다', () => {
    const url = buildTalkAuthorizeUrl({ appKey: 'abc', codeChallenge: 'chal', osVersion: '18.0' });
    expect(url.startsWith('kakaokompassauth://authorize?')).toBe(true);
    const query = new URLSearchParams(url.split('?')[1]);
    expect(query.get('client_id')).toBe('abc');
    expect(query.get('redirect_uri')).toBe('kakaoabc://oauth');
    expect(JSON.parse(query.get('params') ?? '{}')).toEqual({
      code_challenge: 'chal',
      code_challenge_method: 'S256',
    });
    expect(JSON.parse(query.get('headers') ?? '{}').KA).toContain('origin/com.alcong.app');
  });
});
