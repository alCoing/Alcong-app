/**
 * 샘플 수첩. 샘플 데이트마다 자동 초안 페이지를 만들고, 일부에는 두 사람의 한마디를 채웁니다.
 */
import { buildDraftPage } from '@/lib/notebook';
import type { NotebookPage, Who } from '@/types';

import type { DateRecord } from './dateDb';

const NOTES: Record<number, Partial<Record<Who, string>>> = {
  0: {
    me: '서울숲에서 같이 먹은 아이스크림이 제일 맛있었어. 또 가자!',
    partner: '카페에서 네가 웃던 모습이 자꾸 생각나.',
  },
  1: { partner: '한강 바람 시원했다. 다음엔 돗자리 챙겨 가자.' },
  2: { me: '연남동 파스타 또 먹고 싶다.' },
  3: {
    me: '한옥마을 골목이 예뻐서 사진을 엄청 찍었네.',
    partner: '찻집에서 마신 대추차가 따뜻했어.',
  },
};

export function createSampleNotebook(records: DateRecord[]): NotebookPage[] {
  return records
    .filter((r) => r.session.status === 'ENDED')
    .map((rec, i) => {
      const page = buildDraftPage(
        rec,
        `seed-page-${i}`,
        rec.session.endedAt ?? rec.session.startedAt,
      );
      const notes = NOTES[i];
      if (notes) {
        page.notes = { me: notes.me ?? null, partner: notes.partner ?? null };
        page.draft = false;
      }
      return page;
    });
}
