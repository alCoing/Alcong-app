import type { PetSpecies } from '@/types';

/** 펫 종류별 이름과 캐릭터 그림 (Figma 캐릭터 163:2) */
export const PET_SPECIES: Record<
  PetSpecies,
  { label: string; /** require()로 불러온 그림 */ image: number; ratio: number }
> = {
  alcong: {
    label: '알콩',
    image: require('@/assets/images/characters/alkong.png'),
    ratio: 110 / 140,
  },
  dalcong: {
    label: '달콩',
    image: require('@/assets/images/characters/dalkong.png'),
    ratio: 112 / 106,
  },
  kongkong: {
    label: '콩콩',
    image: require('@/assets/images/characters/kongkong.png'),
    ratio: 112 / 106,
  },
};
