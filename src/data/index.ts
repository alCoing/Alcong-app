/**
 * 지금 쓰는 데이터 구현을 고릅니다. 화면과 훅은 여기서만 Repository를 가져옵니다.
 * `EXPO_PUBLIC_DATA_SOURCE=mock|remote` (기본 mock). remote는 서버(`EXPO_PUBLIC_API_URL`)에 붙습니다.
 */
import { mockRealtime, mockRepositories } from '@/data/mock';
import type { RealtimeClient } from '@/data/realtime';
import {
  onSessionExpired as remoteOnSessionExpired,
  remoteCapabilities,
  remoteRealtime,
  remoteRepositories,
} from '@/data/remote';
import type { Repositories } from '@/data/repositories';

export type DataSource = 'mock' | 'remote';

export const dataSource: DataSource =
  process.env.EXPO_PUBLIC_DATA_SOURCE === 'remote' ? 'remote' : 'mock';

export const repositories: Repositories =
  dataSource === 'remote' ? remoteRepositories : mockRepositories;
export const realtime: RealtimeClient = dataSource === 'remote' ? remoteRealtime : mockRealtime;

/** 데이터 구현이 지원하는 기능. 지원하지 않는 기능의 버튼은 화면에서 숨깁니다 */
export interface Capabilities {
  /** 오늘의 주제 콕 찌르기 */
  poke: boolean;
  /** 프로필·우리 사진 지우기 */
  removePhoto: boolean;
}

export const capabilities: Capabilities =
  dataSource === 'remote' ? remoteCapabilities : { poke: true, removePhoto: true };

/** 서버 로그인이 풀렸을 때(토큰 갱신 실패) 알림. 목업은 로그인이 풀리지 않음 */
export const onSessionExpired: (cb: () => void) => () => void =
  dataSource === 'remote' ? remoteOnSessionExpired : () => () => {};

export type { RealtimeClient, RealtimeEvent } from '@/data/realtime';
export type * from '@/data/repositories';
