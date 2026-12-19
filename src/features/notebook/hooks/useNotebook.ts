import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { now } from '@/lib/clock';
import { normalizeNote } from '@/lib/notebook';
import type { Notebook, NotebookPage, PageAttachment, PagePlacement, YearMonth } from '@/types';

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

/** 아직 서버(저장소)에 올리지 않은 손그림. 저장할 때 첨부로 등록한다 */
export type LocalDrawing = { uri: string; aspect: number };

/** 꾸미기 저장에 필요한 계산 (순수): 어떤 첨부를 올리고 지울지, 배치의 임시 id를 실제 id로 바꾸기 전 상태 */
export function planDecorationSave(
  page: Pick<NotebookPage, 'attachments'>,
  placements: readonly PagePlacement[],
  locals: Record<string, LocalDrawing>,
) {
  const used = new Set(placements.filter((p) => p.kind === 'drawing').map((p) => p.refId));
  return {
    /** 새로 올릴 그림 (배치에 쓰이는 것만) */
    upload: Object.entries(locals).filter(([tempId]) => used.has(tempId)),
    /** 배치에서 빠져 지울 기존 첨부 */
    remove: page.attachments.filter((a) => !used.has(a.id)).map((a) => a.id),
  };
}

/**
 * 꾸밈 저장: 새 손그림을 첨부로 올리고, 안 쓰는 첨부는 지우고, 배치를 저장한다.
 * 수첩 화면에는 저장이 끝나기 전에 바로 반영하고(낙관적), 실패하면 되돌린다.
 */
export function useSaveDecoration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      page,
      placements,
      locals,
    }: {
      page: NotebookPage;
      placements: PagePlacement[];
      locals: Record<string, LocalDrawing>;
    }) => {
      const plan = planDecorationSave(page, placements, locals);
      const idMap: Record<string, string> = {};
      for (const [tempId, drawing] of plan.upload) {
        const attachment = await repositories.notebook.addAttachment(page.id, {
          kind: 'drawing',
          uri: drawing.uri,
          aspect: drawing.aspect,
        });
        idMap[tempId] = attachment.id;
      }
      for (const id of plan.remove) await repositories.notebook.removeAttachment(page.id, id);
      const mapped = placements.map((p) =>
        p.kind === 'drawing' && idMap[p.refId] ? { ...p, refId: idMap[p.refId] } : p,
      );
      return repositories.notebook.savePlacements(page.id, mapped);
    },
    onMutate: async ({ page, placements, locals }) => {
      await qc.cancelQueries({ queryKey: queryKeys.notebook });
      const before = qc.getQueryData<NotebookPage>(queryKeys.notebookPage(page.id)) ?? page;
      const plan = planDecorationSave(page, placements, locals);
      const removed = new Set(plan.remove);
      patchPageInCache(qc, page.id, page.month, (p) => ({
        ...p,
        placements,
        attachments: [
          ...p.attachments.filter((a) => !removed.has(a.id)),
          ...plan.upload.map(([id, d]): PageAttachment => ({
            id,
            kind: 'drawing',
            uri: d.uri,
            aspect: d.aspect,
            author: 'me',
            createdAt: now(),
          })),
        ],
        draft: false,
      }));
      return { before };
    },
    onError: (_e, { page }, ctx) => {
      if (ctx) patchPageInCache(qc, page.id, page.month, () => ctx.before);
      void qc.invalidateQueries({ queryKey: queryKeys.notebook });
    },
    onSuccess: (saved) => applySavedPage(qc, saved),
  });
}
