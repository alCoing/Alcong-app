import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePet } from '@/features/pet/hooks/usePet';

import { useSession } from './useSession';

/** 지금 보여 줄 단계 (웹 목업 App.tsx `currentStep`과 같은 규칙) */
export type AppStep =
  | 'loading'
  /** 세션·커플·펫을 처음 불러오다 실패 (로그인 화면으로 잘못 보내지 않도록 따로 둠) */
  | 'error'
  | 'login'
  | 'connect'
  | 'coupleInfo'
  | 'petEgg'
  | 'petName'
  | 'app';

export function useAppStep(): AppStep {
  const session = useSession();
  const couple = useCouple();
  const pet = usePet();

  // 한 번 불러온 값이 있으면 다시 불러오기가 실패해도 그 값으로 계속 진행 (react-query가 값을 유지)
  if (session.isError && session.data === undefined) return 'error';
  if (session.isPending) return 'loading';
  if (!session.data) return 'login';
  if (couple.isError && couple.data === undefined) return 'error';
  if (couple.isPending) return 'loading';
  if (!couple.data) return 'connect';
  if (!couple.data.setupDone) return 'coupleInfo';
  if (pet.isError && pet.data === undefined) return 'error';
  if (pet.isPending) return 'loading';
  if (!pet.data?.hatched) return 'petEgg';
  if (!pet.data.name) return 'petName';
  return 'app';
}

export const ONBOARDING_STEPS: readonly AppStep[] = ['connect', 'coupleInfo', 'petEgg', 'petName'];
