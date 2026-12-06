/** 기기에서 만드는 임시 id (선 id 등). 서버 데이터의 id는 서버가 만듭니다 */
export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
