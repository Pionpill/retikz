import { resolveCategoryDomain, resolveFieldOrderRegistry } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench } from './_workloads';

for (const distinct of [10, 1000]) {
  for (const count of rowCounts) {
    dataBench('order', '类别域/数值升序', 'rows=' + count + ',distinct=' + distinct, () => {
      const values = Array.from({ length: count }, (_, i) => (i * 7919) % distinct);
      const expected = Array.from({ length: distinct }, (_, i) => i);
      const registry = resolveFieldOrderRegistry();
      return {
        run: () => resolveCategoryDomain(values, 'ascending', registry),
        verify: result => expect(result).toEqual(expected),
      };
    });
  }
}
