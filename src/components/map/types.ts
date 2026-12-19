import type { Coordinate } from '@/lib/geo';

/** 지도에 찍는 점의 종류: 머문 곳 / 사진 핀 / 지금 내 위치 */
export type MapMarkerKind = 'stay' | 'photo' | 'current';

export type MapMarker = Coordinate & {
  id: string;
  kind: MapMarkerKind;
  /** 접근성 라벨·말풍선에 쓰는 이름 (예: 장소 이름) */
  label?: string;
  /** 머문 곳 이름표 뒤에 붙이는 보조 글 (예: 체류 시간 "50분") */
  caption?: string;
  /** 사진 핀에 보여 줄 작은 사진 */
  thumbnailUri?: string;
  /** 사진 위치를 경로로 추정했으면 true: 점선 테두리와 "추정" 배지로 구분한다 */
  estimated?: boolean;
};

/** 선택 콜백으로 넘기는 값. 묶음(클러스터)이면 안의 마커 전부 */
export type MapSelection = { markers: MapMarker[]; clustered: boolean };

/** 색을 따로 정하는 경로 한 줄 (예: 나는 핑크, 상대는 파랑) */
export type MapRoute = {
  id: string;
  coordinates: Coordinate[];
  color: string;
};
