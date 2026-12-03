import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows, prepareTransform } from '../_workloads';

for (const count of rowCounts) {
  const shapes = [
    { groups: 10, skewed: false },
    { groups: 100, skewed: false },
    { groups: 10, skewed: true },
  ];
  for (const { groups, skewed } of shapes) {
    for (const kind of ['sum', 'median']) {
      dataBench('transform', 'summarize/' + kind, `rows=${count},groups=${groups},skewed=${skewed}`, () => {
        const rows = makeRows(count, groups, skewed);
        const apply = prepareTransform({
          kind: 'summarize',
          params: {
            groupBy: ['group'],
            metrics: [{ kind, field: 'x', as: 'value' }],
          },
        });
        const members = Map.groupBy(rows, row => row.group);
        const expected = new Map(
          Array.from(members, ([group, items]) => {
            const sorted = items.map(row => row.x).sort((a, b) => a - b);
            const middle = (sorted.length - 1) / 2;
            const median = (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2;
            return [group, kind === 'median' ? median : sorted.reduce((sum, value) => sum + value, 0)];
          }),
        );
        return {
          run: () => apply(rows),
          verify: result => {
            expect(result.map(row => [row.group, row.value])).toEqual([...expected]);
          },
        };
      });
    }
  }
}
