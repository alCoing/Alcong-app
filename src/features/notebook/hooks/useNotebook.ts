import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { now } from '@/lib/clock';
import { normalizeNote } from '@/lib/notebook';
import type { Notebook, NotebookPage, YearMonth } from '@/types';

/** 페이지가 있는 달 (최신순) */
export function useNotebookMonths() {
  return useQuery({
    queryKey: queryKeys.notebookMonths,
    queryFn: () => repositories.notebook.listMonths(),
  });
}

/** 한 달 수첩 (표지 정보 + 페이지) */
export function useNotebookMonth(yyyyMM: YearMonth) {
  return useQuery({
    queryKey: queryKeys.notebookMonth(yyyyMM),
    queryFn: () => repositories.notebook.getMonth(yyyyMM),
  });
}

export function useNotebookPage(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.notebookPage(id ?? ''),
    queryFn: () => repositories.notebook.getPage(id!),
    enabled: !!id,
  });
}

/** 캐시 안의 페이지(단건, 월 목록)를 같이 고친다. 낙관적 갱신과 저장 결과 반영에 쓴다 */
export function patchPageInCache(
  qc: QueryClient,
  pageId: string,
  month: YearMonth,
  patch: (page: NotebookPage) => NotebookPage,
) {
  qc.setQueryData<NotebookPage>(queryKeys.notebookPage(pageId), (p) => (p ? patch(p) : p));
  qc.setQueryData<Notebook>(queryKeys.notebookMonth(month), (nb) =>
    nb ? { ...nb, pages: nb.pages.map((p) => (p.id === pageId ? patch(p) : p)) } : nb,
  );
}

/** 저장한 페이지를 캐시에 넣고 목록은 서버(목업) 기준으로 다시 맞춘다 */
export function applySavedPage(qc: QueryClient, saved: NotebookPage) {
  patchPageInCache(qc, saved.id, saved.month, () => saved);
  void qc.invalidateQueries({ queryKey: queryKeys.notebook });
}

/** 데이트 요약에서 "수첩에 남기기": 초안이 없으면 만들고 페이지를 돌려준다 */
export function useEnsureNotebookDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dateId: string) => repositories.notebook.ensureDraftFromDate(dateId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.notebook }),
  });
}

/** 내 한마디 저장. 화면에는 바로 반영하고, 실패하면 되돌린다 */
export function useSaveNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ page, text }: { page: NotebookPage; text: string }) =>
      repositories.notebook.saveNote(page.id, text),
    onMutate: async ({ page, text }) => {
      await qc.cancelQueries({ queryKey: queryKeys.notebook });
      const before = qc.getQueryData<NotebookPage>(queryKeys.notebookPage(page.id)) ?? page;
      patchPageInCache(qc, page.id, page.month, (p) => ({
        ...p,
        notes: { ...p.notes, me: normalizeNote(text) },
        draft: false,
        updatedAt: now(),
      }));
      return { before };
    },
    onError: (_e, { page }, ctx) => {
      if (ctx) patchPageInCache(qc, page.id, page.month, () => ctx.before);
    },
    onSuccess: (saved) => applySavedPage(qc, saved),
  });
}

/** 페이지에 쓸 사진과 순서 저장 */
export function useSavePagePhotos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pageId, photoIds }: { pageId: string; photoIds: string[] }) =>
      repositories.notebook.savePagePhotos(pageId, photoIds),
    onSuccess: (saved) => applySavedPage(qc, saved),
  });
}
