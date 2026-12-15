/**
 * 앱으로 들어오는 주소를 라우트로 바꾸기 전에 거치는 곳.
 * 카카오 로그인이 끝나면 SDK가 `oauth?code=...` 주소로 앱을 다시 여는데, 이건 화면 주소가 아니라
 * SDK가 직접 처리하는 값이라 라우터가 해석하면 Unmatched Route 화면이 뜹니다.
 * 이런 주소는 시작 화면으로 돌려서 로그인 상태에 맞는 화면이 보이게 합니다.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/(^|[/:])oauth(\?|\/|$)/.test(path)) return '/';
  } catch {}
  return path;
}
