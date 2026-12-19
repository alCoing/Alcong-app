import type { DateSession } from '@/types';

/**
 * 홈 데이트 카드의 모양.
 * - idle: 진행 중인 데이트 없음 → 큰 '데이트 시작' 버튼
 * - mine: 내가 기록 중 → 경과 시간·거리, 진행 화면으로
 * - partner: 상대가 시작했고 아직 합류 전 → 합류하기
 */
export type DateCardState = 'idle' | 'mine' | 'partner';

/**
 * `joinedId`는 이 기기가 위치를 기록 중인 데이트. 상대가 시작했어도 이미 합류했으면 '내 진행'이다.
 * (내가 시작한 데이트는 기기 저장값이 지워졌어도 내 진행으로 본다)
 */
export function dateCardState(
  active: Pick<DateSession, 'id' | 'startedBy'> | null | undefined,
  joinedId: string | null,
): DateCardState {
  if (!active) return 'idle';
  if (active.startedBy === 'partner' && joinedId !== active.id) return 'partner';
  return 'mine';
}
