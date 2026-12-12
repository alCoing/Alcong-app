/**
 * 기기에서 만드는 id (선 id, 메시지 id 등). UUID v4 형식입니다.
 * 서버가 선 id와 `clientMessageId`를 UUID로만 받아서 이 형식을 씁니다. 서버 데이터의 id는 서버가 만듭니다.
 */
export function uid(): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += hex[(Math.random() * 4) | 8];
    else out += hex[(Math.random() * 16) | 0];
  }
  return out;
}
