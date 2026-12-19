/**
 * 월간 수첩 '우리들의 만남' 도메인 타입. 서버 계획(Alcong-server #33 `JournalEntry`, #34 첨부·배치)의 필드를 따릅니다.
 * 서버 쪽 이름 `journal`은 앱에서 `notebook`(수첩)으로 부릅니다. API가 나오면 이 파일을 먼저 맞추세요.
 */
import type { DateKey, Timestamp, Who } from './index';
import type { YearMonth } from './date';

/** 페이지에 놓인 사진. 서버는 데이트 사진 id(`photoId`)와 주소를 함께 줍니다 */
export interface NotebookPhoto {
  /** 데이트 사진 id (`DatePhoto.id`) */
  id: string;
  uri: string;
}

/** 손그림 첨부 (서버 #34: presign 업로드 뒤 페이지에 첨부) */
export interface PageAttachment {
  id: string;
  kind: 'drawing';
  uri: string;
  /** 그림 가로/세로 비율 (페이지에 붙일 때 모양을 맞춤) */
  aspect: number;
  author: Who;
  createdAt: Timestamp;
}

/** 손그림 첨부를 올릴 때 보내는 값. 서버는 presign 업로드 뒤 주소를 받고, 목업은 로컬 주소를 그대로 둡니다 */
export interface PageAttachmentInput {
  kind: 'drawing';
  uri: string;
  aspect: number;
}

/**
 * 페이지 위에 놓인 꾸밈 하나 (서버 #34 "배치 정보 x, y, 회전, 크기").
 * 좌표는 페이지 크기 대비 0~1 (꾸밈의 중심), 회전은 라디안, 크기는 기본 크기 대비 배율, `z`가 클수록 위.
 */
export interface PagePlacement {
  id: string;
  kind: 'sticker' | 'drawing';
  /** sticker: 스티커 id, drawing: 첨부 id */
  refId: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  z: number;
}

/** 데이트 1개당 1페이지 (서버 `JournalEntry`) */
export interface NotebookPage {
  id: string;
  /** 이 페이지가 기록하는 데이트 */
  dateSessionId: string;
  /** 데이트 시작 날짜 */
  date: DateKey;
  month: YearMonth;
  title: string;
  /** 페이지에 쓰는 사진 (순서대로 배치) */
  photos: NotebookPhoto[];
  /** 머문 곳 이름 (시간순) */
  places: string[];
  /** 각자 한마디. 안 썼으면 null */
  notes: Record<Who, string | null>;
  attachments: PageAttachment[];
  placements: PagePlacement[];
  /** 데이트가 끝나 자동으로 만들어졌고 아직 아무도 손대지 않음 */
  draft: boolean;
  updatedAt: Timestamp;
}

/** 월간 수첩: 표지와 페이지 목록 (서버 `GET /journal?month=YYYY-MM`) */
export interface Notebook {
  month: YearMonth;
  /** 표지 문구 */
  coverTitle: string;
  /** 그 달 데이트 수 */
  dateCount: number;
  /** 그 달 데이트에서 모은 사진 수 */
  photoCount: number;
  /** 날짜순 (오래된 것이 먼저) */
  pages: NotebookPage[];
}
