import { resolveRowSelectorImplementationRegistry } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows } from '../_workloads';

for (const count of rowCounts) {
  dataBench('operators', 'selector/top-5', 'rows=' + count, () => {
    const rows = makeRows(count);
    const selector = resolveRowSelectorImplementationRegistry().get('top')!;
    const operation = selector.definition.schema.parse({ kind: 'top', by: 'x', n: 5 });
    return {
      run: () => selector.select(rows, operation as never),
      verify: result => {
        expect(result.map(({ rank, row }) => [rank, row.x])).toEqual(
          Array.from({ length: 5 }, (_, i) => [i + 1, count - i - 1]),
        );
      },
    };
  });
}
