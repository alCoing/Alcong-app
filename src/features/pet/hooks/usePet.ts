import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';

/** 펫 상태 (배고픔은 서버가 지금 시각 기준으로 계산). 커플이 없으면 null */
export function usePet() {
  return useQuery({
    queryKey: queryKeys.pet,
    queryFn: () => repositories.pet.getPet(),
  });
}

export function useExpToday() {
  return useQuery({
    queryKey: queryKeys.petExpToday,
    queryFn: () => repositories.pet.getExpToday(),
  });
}

export function useRoomItems() {
  return useQuery({
    queryKey: queryKeys.petRoomItems,
    queryFn: () => repositories.pet.getRoomItems(),
  });
}

function useInvalidatePet() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.pet });
}

export function useHatchPet() {
  const invalidate = useInvalidatePet();
  return useMutation({ mutationFn: () => repositories.pet.hatch(), onSuccess: invalidate });
}

export function useNamePet() {
  const invalidate = useInvalidatePet();
  return useMutation({
    mutationFn: (name: string) => repositories.pet.name(name),
    onSuccess: invalidate,
  });
}

/** 밥 주기. 결과의 `ok: false`는 하루 횟수를 다 쓴 경우 */
export function useFeedPet() {
  const invalidate = useInvalidatePet();
  return useMutation({ mutationFn: () => repositories.pet.feed(), onSuccess: invalidate });
}

export function usePatPet() {
  const invalidate = useInvalidatePet();
  return useMutation({ mutationFn: () => repositories.pet.pat(), onSuccess: invalidate });
}

export function useToggleRoomItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.pet.toggleRoomItem(id),
    onSuccess: (items) => qc.setQueryData(queryKeys.petRoomItems, items),
  });
}
