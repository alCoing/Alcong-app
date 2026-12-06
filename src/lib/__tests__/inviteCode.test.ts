import { CODE_CHARS, isCompleteCode, normalizeCode } from '@/lib/inviteCode';

describe('초대 코드 형식', () => {
  it('헷갈리는 문자 0, O, 1, I는 쓰지 않는다', () => {
    for (const c of ['0', 'O', '1', 'I']) expect(CODE_CHARS).not.toContain(c);
    expect(CODE_CHARS).toHaveLength(32);
  });

  it('소문자는 대문자로, 공백·기호·쓰지 않는 문자는 빼고, 6자리로 자른다', () => {
    expect(normalizeCode('k7m-2qp')).toBe('K7M2QP');
    expect(normalizeCode(' xp rd 24 ')).toBe('XPRD24');
    expect(normalizeCode('O0I1AB')).toBe('AB');
    expect(normalizeCode('ABCDEFGH')).toBe('ABCDEF');
    expect(normalizeCode('')).toBe('');
  });

  it('6자리를 모두 쓸 수 있는 문자로 채웠을 때만 완성', () => {
    expect(isCompleteCode('K7M2QP')).toBe(true);
    expect(isCompleteCode('K7M2Q')).toBe(false);
    expect(isCompleteCode('k7m2qp')).toBe(false);
    expect(isCompleteCode('K7M2Q0')).toBe(false);
  });
});
