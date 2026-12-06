/**
 * 지금 쓰는 데이터 구현을 고릅니다. 화면과 훅은 여기서만 Repository를 가져옵니다.
 * `EXPO_PUBLIC_DATA_SOURCE=mock|remote` (기본 mock). 서버 구현(remote)은 서버 연동 때 만듭니다.
 */
import { mockRealtime, mockRepositories } from '@/data/mock';
import type { RealtimeClient } from '@/data/realtime';
import type { Repositories } from '@/data/repositories';

export type DataSource = 'mock' | 'remote';

export const dataSource: DataSource =
  process.env.EXPO_PUBLIC_DATA_SOURCE === 'remote' ? 'remote' : 'mock';

if (dataSource === 'remote') {
  throw new Error('EXPO_PUBLIC_DATA_SOURCE=remote: 서버 구현은 아직 없어요. mock을 쓰세요.');
}

export const repositories: Repositories = mockRepositories;
export const realtime: RealtimeClient = mockRealtime;

export type { RealtimeClient, RealtimeEvent } from '@/data/realtime';
export type * from '@/data/repositories';
