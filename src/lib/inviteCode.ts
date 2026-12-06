/**
 * 초대 코드 형식. 코드가 맞는지(존재, 만료, 사용됨)는 서버가 판단하고, 앱은 형식만 맞춥니다.
 * 헷갈리는 문자 0/O, 1/I는 쓰지 않습니다.
 */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/** 입력값을 코드 형식으로 정리: 대문자로 바꾸고, 쓰지 않는 문자를 빼고, 6자리로 자름 */
export function normalizeCode(input: string): string {
  return input
    .toUpperCase()
    .split('')
    .filter((c) => CODE_CHARS.includes(c))
    .join('')
    .slice(0, CODE_LENGTH);
}

/** 6자리가 모두 쓸 수 있는 문자인지 */
export function isCompleteCode(code: string): boolean {
  return code.length === CODE_LENGTH && normalizeCode(code) === code;
}

/** 초대 링크 (앱 스킴) */
export function inviteLink(code: string): string {
  return `alcong://invite/${code}`;
}
