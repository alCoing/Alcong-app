/** 목업 id. 실제 id는 서버가 만듭니다 */
export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
