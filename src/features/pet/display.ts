import type { ImageSource } from 'expo-image';

import type { Pet, PetSpecies, TodayTopic } from '@/types';

/** 하루 돌보기 횟수 (서버 규칙과 같은 값. 화면의 "0/3" 표시에만 씀) */
export const CARE_MAX = { feed: 3, pat: 5 } as const;

/** 배고픔이 이 값 이상이면 배고프다고 말함 (서버의 배고픔 알림 기준과 같음) */
const HUNGRY = 80;

/** 이 레벨이 되면 어른 */
export const ADULT_LEVEL = 5;

export const PET_IMAGES: Record<PetSpecies, ImageSource> = {
  alcong: require('@/assets/images/characters/alkong.png'),
  dalcong: require('@/assets/images/characters/dalkong.png'),
  kongkong: require('@/assets/images/characters/kongkong.png'),
};

/** 경험치 얻는 법 (Figma 142:90). 값은 서버 규칙을 그대로 보여 줌 */
export const EXP_GUIDE: readonly { label: string; exp: number }[] = [
  { label: '오늘의 주제 둘 다 완료', exp: 30 },
  { label: '연속 완료 보너스 (하루당)', exp: 5 },
  { label: '그림 보내기', exp: 10 },
  { label: '채팅 (하루 5번까지)', exp: 2 },
  { label: '밥 주기, 쓰다듬기', exp: 5 },
  { label: '둘 다 같은 날 활동', exp: 10 },
];

/** "Lv.3 아기" */
export function levelLabel(pet: Pick<Pet, 'level' | 'stage'>): string {
  const stage = pet.stage === 'adult' ? '어른' : pet.stage === 'egg' ? '알' : '아기';
  return `Lv.${pet.level} ${stage}`;
}

/** 오늘 한 횟수 "0/3" */
export function careCounter(pet: Pick<Pet, 'careLeft'>, kind: 'feed' | 'pat'): string {
  const used = CARE_MAX[kind] - pet.careLeft[kind];
  return `${Math.max(0, used)}/${CARE_MAX[kind]}`;
}

/** 홈 펫 말풍선. 배고프면 밥, 아니면 오늘의 주제 이야기 */
export function petSpeech(
  pet: Pet | null | undefined,
  today: TodayTopic | null | undefined,
): string {
  if (pet && pet.hunger >= HUNGRY) return '배고파요… 밥 주세요!';
  if (!today) return '오늘도 같이 놀자!';
  const { topic } = today;
  if (topic.revealed) return '오늘 그림 정말 멋져요!';
  if (topic.mine) return '상대 그림이 기다려져요!';
  return `오늘은 '${topic.title}' 그려줘!`;
}
