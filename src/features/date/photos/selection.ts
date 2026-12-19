/**
 * 올릴 사진 선택 상태. "기본 전체 선택"이라 해제한 것만 기억한다.
 * 쪽 단위로 사진이 더 불러와져도 새 사진은 자동으로 선택돼 있다.
 */
export type Deselected = ReadonlySet<string>;

export const NONE_DESELECTED: Deselected = new Set();

export function toggle(deselected: Deselected, id: string): Deselected {
  const next = new Set(deselected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export const isSelected = (deselected: Deselected, id: string) => !deselected.has(id);

/** 지금 보이는 사진 중 선택된 것 */
export function selectedOf<T>(items: readonly T[], idOf: (t: T) => string, deselected: Deselected) {
  return items.filter((t) => !deselected.has(idOf(t)));
}

/** 전체 해제: 지금 있는 사진을 모두 해제 상태로 */
export function deselectAll(ids: readonly string[]): Deselected {
  return new Set(ids);
}

/** 모두 선택돼 있는지 (버튼 문구를 "모두 해제"/"모두 선택"으로 바꾸는 데 쓴다) */
export function allSelected(ids: readonly string[], deselected: Deselected) {
  return ids.length > 0 && ids.every((id) => !deselected.has(id));
}
