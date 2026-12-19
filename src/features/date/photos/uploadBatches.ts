export interface BatchResult<T> {
  /** 올리지 못한 항목. 다시 시도할 때 그대로 넘긴다 */
  failed: T[];
}

/**
 * 여러 장을 몇 장씩 묶어서 올린다. 한 묶음이 실패하면 장별로 다시 시도해서
 * 문제 있는 사진 한두 장 때문에 묶음 전체가 실패로 남지 않게 한다.
 * `onProgress`는 처리한 장 수(성공+실패)로 불린다.
 */
export async function uploadInBatches<T>(
  items: readonly T[],
  opts: {
    batchSize: number;
    send: (batch: T[]) => Promise<void>;
    onProgress?: (processed: number, total: number) => void;
  },
): Promise<BatchResult<T>> {
  const failed: T[] = [];
  let processed = 0;
  const report = (n: number) => {
    processed += n;
    opts.onProgress?.(processed, items.length);
  };

  opts.onProgress?.(0, items.length);
  for (let i = 0; i < items.length; i += opts.batchSize) {
    const batch = items.slice(i, i + opts.batchSize);
    try {
      await opts.send(batch);
      report(batch.length);
    } catch {
      if (batch.length === 1) {
        failed.push(batch[0]);
        report(1);
        continue;
      }
      for (const one of batch) {
        try {
          await opts.send([one]);
        } catch {
          failed.push(one);
        }
        report(1);
      }
    }
  }
  return { failed };
}
