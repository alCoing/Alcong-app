import { resetDateDbForTest } from '@/data/mock/dateDb';
import { resetNotebookDbForTest } from '@/data/mock/notebookDb';
import { resetDbForTest, setFailReads } from '@/data/mock/db';
import { stopPartner } from '@/data/mock/partner';

/** 2026-12-06(일) 오전 10시에 고정. 목업 지연은 테스트에서 0 */
export const TEST_NOW = new Date(2026, 11, 6, 10, 0);

export function setupMockTest() {
  beforeEach(async () => {
    jest.useFakeTimers({
      now: TEST_NOW,
      doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'],
    });
    await resetDbForTest();
    await resetDateDbForTest();
    await resetNotebookDbForTest();
    setFailReads(false);
  });

  afterEach(() => {
    stopPartner();
    jest.useRealTimers();
  });
}
