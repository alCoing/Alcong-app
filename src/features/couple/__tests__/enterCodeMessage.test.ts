import { enterCodeMessage } from '@/features/couple/enterCodeMessage';

const fail = (error: 'invalid' | 'expired' | 'used' | 'self' | 'locked', failCount = 1) =>
  ({ ok: false, error, failCount, maxFails: 5, lockedUntil: null }) as const;

describe('코드 입력 실패 문구', () => {
  it('Figma 문구와 같고, 틀린 횟수를 붙인다', () => {
    expect(enterCodeMessage(fail('expired'))).toBe(
      '만료된 코드예요. 상대에게 새 코드를 받아 주세요. (1/5)',
    );
    expect(enterCodeMessage(fail('invalid', 3))).toContain('(3/5)');
    expect(enterCodeMessage(fail('used', 2))).toContain('(2/5)');
  });

  it('내 코드와 잠금은 횟수를 붙이지 않는다', () => {
    expect(enterCodeMessage(fail('self', 0))).toBe('내가 만든 코드는 입력할 수 없어요.');
    expect(enterCodeMessage(fail('locked', 0))).toBe(
      '5번 틀렸어요. 1분 뒤에 다시 입력할 수 있어요.',
    );
  });
});
