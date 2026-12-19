/**
 * 수첩 순수 규칙: 한마디 다듬기, 사진 고르기·순서 바꾸기, 초안 만들기.
 * 목업 Repository(서버 규칙 흉내)와 화면이 같은 값을 쓰도록 여기에 둡니다.
 */
import { dateKey, weekdayOf } from '@/lib/date';
import { toYearMonth } from '@/lib/month';
import type { DateDetail, DatePhoto, NotebookPage, NotebookPhoto, Timestamp } from '@/types';

/** 한마디 글자 수 제한 (서버가 정하면 맞춘다) */
export const NOTE_MAX_LENGTH = 140;
/** 페이지에 쓸 수 있는 사진 수 (페이지 한 장에 폴라로이드가 겹치지 않는 한계) */
export const MAX_PAGE_PHOTOS = 6;

/** 앞뒤 공백을 떼고 글자 수 제한에 맞춤. 비면 null (한마디 지우기) */
export function normalizeNote(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  // 이모지 같은 두 칸짜리 글자가 잘리지 않게 글자 단위로 자름
  return [...trimmed].slice(0, NOTE_MAX_LENGTH).join('');
}

/** 글자 수 (이모지도 한 글자로 센다) */
export function noteLength(text: string): number {
  return [...text].length;
}

/** "12월 6일 일요일" */
export function pageTitle(ts: Timestamp): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${weekdayOf(dateKey(ts))}요일`;
}

/** 촬영 순서대로 최대 `max`장. 넘치면 고르게 솎아서 데이트 전체가 담기게 한다 */
export function pickDefaultPhotos<T extends Pick<DatePhoto, 'takenAt'>>(
  photos: readonly T[],
  max = MAX_PAGE_PHOTOS,
): T[] {
  const sorted = [...photos].sort((a, b) => a.takenAt - b.takenAt);
  if (sorted.length <= max) return sorted;
  if (max <= 1) return sorted.slice(0, Math.max(0, max));
  const picked: T[] = [];
  for (let i = 0; i < max; i += 1)
    picked.push(sorted[Math.round((i * (sorted.length - 1)) / (max - 1))]);
  return picked;
}

/** 고른 사진 id를 데이트 사진 안에 있는 것만, 중복 없이, 순서 유지, 최대 개수로 정리 */
export function resolvePagePhotos(
  available: readonly Pick<DatePhoto, 'id' | 'uri'>[],
  ids: readonly string[],
  max = MAX_PAGE_PHOTOS,
): NotebookPhoto[] {
  const byId = new Map(available.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const out: NotebookPhoto[] = [];
  for (const id of ids) {
    const p = byId.get(id);
    if (!p || seen.has(id)) continue;
    seen.add(id);
    out.push({ id: p.id, uri: p.uri });
    if (out.length >= max) break;
  }
  return out;
}

/** 사진 선택 켜고 끄기. 가득 찼으면 새로 고르지 못하고 그대로 */
export function toggleSelection(
  ids: readonly string[],
  id: string,
  max = MAX_PAGE_PHOTOS,
): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  return ids.length >= max ? [...ids] : [...ids, id];
}

/** 순서 바꾸기 (범위를 벗어나면 그대로) */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list];
  if (from < 0 || from >= out.length || to < 0 || to >= out.length || from === to) return out;
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/** 데이트가 끝났을 때 자동으로 만드는 초안 (사진은 고르게, 머문 곳은 시간순) */
export function buildDraftPage(detail: DateDetail, id: string, at: Timestamp): NotebookPage {
  const { session } = detail;
  const startedAt = session.startedAt;
  const places = [...detail.stays]
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((s) => s.placeName)
    .filter((n): n is string => !!n);
  return {
    id,
    dateSessionId: session.id,
    date: dateKey(startedAt),
    month: toYearMonth(startedAt),
    title: pageTitle(startedAt),
    photos: pickDefaultPhotos(detail.photos).map((p) => ({ id: p.id, uri: p.uri })),
    places,
    notes: { me: null, partner: null },
    attachments: [],
    placements: [],
    draft: true,
    updatedAt: at,
  };
}
