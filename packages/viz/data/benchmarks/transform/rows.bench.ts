import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows, prepareTransform } from '../_workloads';

for (const count of rowCounts) {
  dataBench('transform', 'derive-interval', 'rows=' + count, () => {
    const rows = makeRows(count);
    const apply = prepareTransform({ kind: 'derive-interval', params: { from: 'x' } });
    return {
      run: () => apply(rows),
      verify: result => {
        expect(result).toHaveLength(count);
        expect(result[count - 1]).toEqual({ ...rows[count - 1], y0: 0, y1: rows[count - 1].x });
      },
    };
  });
  dataBench('transform', 'sort/乱序', 'rows=' + count, () => {
    const rows = makeRows(count);
    const apply = prepareTransform({ kind: 'sort', params: { field: 'x' } });
    return {
      run: () => apply(rows),
      verify: result => {
        expect(result).toHaveLength(count);
        expect(result.every((row, index) => row.x === index)).toBe(true);
      },
    };
  });
}
