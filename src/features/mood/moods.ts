import type { ImageSource } from 'expo-image';

import type { MoodId } from '@/types';

export type MoodDef = {
  id: MoodId;
  /** 고르기 시트 이름 (Figma 137:285) */
  label: string;
  /** 홈 기분 메모 동그라미 안 짧은 말 (Figma 158:6 "설레~네") */
  short: string;
  image: ImageSource;
};

/** 오늘 기분 6종. 순서는 Figma 시트 순서 */
export const MOODS: readonly MoodDef[] = [
  { id: 'good', label: '좋아', short: '좋아~', image: require('@/assets/images/moods/good.png') },
  {
    id: 'flutter',
    label: '설레',
    short: '설레~네',
    image: require('@/assets/images/moods/flutter.png'),
  },
  { id: 'calm', label: '평온', short: '평온~', image: require('@/assets/images/moods/calm.png') },
  {
    id: 'tired',
    label: '피곤',
    short: '피곤해',
    image: require('@/assets/images/moods/tired.png'),
  },
  { id: 'sad', label: '슬퍼', short: '슬퍼…', image: require('@/assets/images/moods/sad.png') },
  { id: 'angry', label: '화나', short: '화나!', image: require('@/assets/images/moods/angry.png') },
];

export function findMood(id: MoodId | null | undefined): MoodDef | undefined {
  return MOODS.find((m) => m.id === id);
}
