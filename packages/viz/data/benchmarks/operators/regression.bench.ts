import { resolveRegression } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows } from '../_workloads';

for (const count of rowCounts) {
  dataBench('operators', 'regression/linear-fit', 'rows=' + count, () => {
    const pairs = makeRows(count).map(({ x, y }) => ({ x, y }));
    const regression = resolveRegression({ kind: 'linear' });
    return {
      run: () => regression.fit(pairs),
      verify: result => {
        expect(result.predict(0)).toBeCloseTo(1, 6);
        expect(result.predict(count)).toBeCloseTo(2 * count + 1, 6);
      },
    };
  });
}
