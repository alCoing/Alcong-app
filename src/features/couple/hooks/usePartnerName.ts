import { useCouple } from './useCouple';

/** 화면에 부를 상대 이름: 애칭이 있으면 애칭, 없으면 상대 이름 */
export function usePartnerName(): string {
  const { data: couple } = useCouple();
  return couple?.partnerNickname || couple?.partner.name || '상대';
}
