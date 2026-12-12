/** 메시지 id → 보낸 시각. 읽음 위치(마지막으로 읽은 메시지 id)를 시각으로 바꿀 때 씀 */
const times = new Map<string, number>();

export function rememberMessageTime(id: string, createdAt: number) {
  times.set(id, createdAt);
}

export function messageTime(id: string): number | null {
  return times.get(id) ?? null;
}

export function resetChatCache() {
  times.clear();
}
