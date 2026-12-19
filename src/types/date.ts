/**
 * 데이트 기록 도메인 타입. 서버 계획(Alcong-server #24~#35)의 필드 이름을 그대로 따릅니다.
 * 서버 API가 나오면 이 파일을 먼저 맞추세요.
 */
import type { Timestamp, Who } from './index';

export type DateStatus = 'ACTIVE' | 'ENDED';

/** 요약 계산 상태. 서버는 종료 뒤 작업(BullMQ)으로 계산해서 '계산 중' 상태가 있습니다 (서버 #26) */
export type SummaryState = 'pending' | 'ready';

export interface DateSession {
  id: string;
  status: DateStatus;
  /** 시작한 사람 (나 또는 상대) */
  startedBy: Who;
  startedAt: Timestamp;
  /** 진행 중이면 null */
  endedAt: Timestamp | null;
  /** 종료 전·계산 중이면 null */
  summary: DateSummary | null;
  summaryState: SummaryState;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface DateSummary {
  /** 총 이동 거리 (미터) */
  distanceM: number;
  /** 데이트 시간 (초) */
  durationSec: number;
  stayCount: number;
  photoCount: number;
  /** 지도에 그릴 단순화한 경로 (Douglas-Peucker) */
  simplifiedPath: LatLng[];
}

/** 위치 포인트. `clientPointId`는 기기가 발급한 UUID라 다시 올려도 한 번만 저장됩니다 (서버 #25) */
export interface TrackPoint extends LatLng {
  clientPointId: string;
  /** 미터. 모르면 null */
  accuracy: number | null;
  /** m/s. 모르면 null */
  speed: number | null;
  recordedAt: Timestamp;
  /** 기록한 사람. 둘이 각자 기록할 수 있음 */
  author: Who;
}

/** 머문 곳 (서버 #27, #28) */
export interface Stay extends LatLng {
  id: string;
  /** 역지오코딩 결과. 실패했거나 아직이면 null */
  placeName: string | null;
  startedAt: Timestamp;
  endedAt: Timestamp;
}

export interface DatePhoto {
  id: string;
  /** 앱이 읽은 사진 주소 (서버는 썸네일·원본 URL) */
  uri: string;
  takenAt: Timestamp;
  /** 사진에 위치가 없으면 null. 경로로 추정했으면 값이 있고 `locationEstimated`가 true */
  lat: number | null;
  lng: number | null;
  locationEstimated: boolean;
  author: Who;
  /** 기기 사진 id. 같은 사진 중복 등록 방지 (서버 clientAssetId) */
  clientId: string;
}

export type DatePhotoInput = Pick<DatePhoto, 'uri' | 'takenAt' | 'lat' | 'lng' | 'clientId'> & {
  /** 앱이 경로로 추정한 위치면 true (사진 자체에 위치가 없을 때). 없으면 false로 본다 */
  locationEstimated?: boolean;
};

/** 상세 조회 (서버 `GET /dates/:id`) */
export interface DateDetail {
  session: DateSession;
  tracks: TrackPoint[];
  stays: Stay[];
  photos: DatePhoto[];
}

/** 목록 항목 (서버 `GET /dates?month=`): 날짜, 대표 사진, 장소 이름 몇 개, 거리, 시간 */
export interface DateListItem {
  id: string;
  status: DateStatus;
  startedAt: Timestamp;
  endedAt: Timestamp | null;
  coverPhoto: string | null;
  placeNames: string[];
  distanceM: number;
  durationSec: number;
  photoCount: number;
}

/** `yyyyMM` 형식 (예: 202612) */
export type YearMonth = string;
