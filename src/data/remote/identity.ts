/** 내 사용자 id. 서버는 `userId`로 말하고 앱은 `me`/`partner`로 말해서, 변환할 때 필요합니다 */
let myId: string | null = null;

export function setMyId(id: string | null) {
  myId = id;
}

export function getMyId(): string | null {
  return myId;
}
