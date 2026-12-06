import type { EnterCodeResult } from '@/types';

/** 코드 입력 실패 문구 (Figma 136:113: "만료된 코드예요. 상대에게 새 코드를 받아 주세요. (1/5)") */
export function enterCodeMessage(result: Extract<EnterCodeResult, { ok: false }>): string {
  const count = `(${result.failCount}/${result.maxFails})`;
  switch (result.error) {
    case 'invalid':
      return `없는 코드예요. 다시 확인해 주세요. ${count}`;
    case 'expired':
      return `만료된 코드예요. 상대에게 새 코드를 받아 주세요. ${count}`;
    case 'used':
      return `이미 연결에 쓰인 코드예요. ${count}`;
    case 'self':
      return '내가 만든 코드는 입력할 수 없어요.';
    case 'locked':
      return `${result.maxFails}번 틀렸어요. 1분 뒤에 다시 입력할 수 있어요.`;
  }
}
