import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePet } from '@/features/pet/hooks/usePet';

import { useSession } from './useSession';

/** 지금 보여 줄 단계 (웹 목업 App.tsx `currentStep`과 같은 규칙) */
export type AppStep = 'loading' | 'login' | 'connect' | 'coupleInfo' | 'petEgg' | 'petName' | 'app';

export function useAppStep(): AppStep {
  const session = useSession();
  const couple = useCouple();
  const pet = usePet();

  if (session.isPending) return 'loading';
  if (!session.data) return 'login';
  if (couple.isPending) return 'loading';
  if (!couple.data) return 'connect';
  if (!couple.data.setupDone) return 'coupleInfo';
  if (pet.isPending) return 'loading';
  if (!pet.data?.hatched) return 'petEgg';
  if (!pet.data.name) return 'petName';
  return 'app';
}

export const ONBOARDING_STEPS: readonly AppStep[] = ['connect', 'coupleInfo', 'petEgg', 'petName'];
