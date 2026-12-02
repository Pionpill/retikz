import { applyTransforms, applyTransformsToDataView, readSourceIndices } from '@retikz/data';
import type { IRDataTransform } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows, model, prepareOptions } from './_workloads';

const summary: IRDataTransform = {
  kind: 'summarize',
  params: {
    groupBy: ['group'],
    metrics: [{ kind: 'sum', field: 'x', as: 'total' }],
  },
};

for (const count of rowCounts) {
  for (const mode of ['off', 'provenance', 'lineage'] as const) {
    dataBench('execution', 'DataView/汇总/' + mode, 'rows=' + count, () => {
      const rows = makeRows(count);
      const view = { rows, model };
      const operations = [summary];
      const options = { ...prepareOptions(), provenance: mode === 'provenance', lineage: mode === 'lineage' };
      const members = Map.groupBy(
        rows.map((row, index) => ({ ...row, index })),
        row => row.group,
      );
      return {
        run: () => applyTransformsToDataView(view, operations, options),
        verify: result => {
          expect(result.dataView.rows).toHaveLength(members.size);
          for (const row of result.dataView.rows) {
            const group = members.get(String(row.group))!;
            expect(row.total).toBe(group.reduce((sum, member) => sum + member.x, 0));
            expect(readSourceIndices(row)).toEqual(options.provenance ? group.map(member => member.index) : undefined);
          }
          expect(result.lineage?.events.map(event => event.kind)).toEqual(
            options.lineage ? ['source', 'transformStep'] : undefined,
          );
        },
      };
    });
  }
  dataBench('execution', 'DataView/分组求和后降序', 'rows=' + count, () => {
    const rows = makeRows(count);
    const view = { rows, model };
    const options = prepareOptions();
    const chain: Array<IRDataTransform> = [summary, { kind: 'sort', params: { field: 'total', order: 'descending' } }];
    const expected = Array.from(
      Map.groupBy(rows, row => row.group),
      ([group, members]) => ({ group, total: members.reduce((sum, row) => sum + row.x, 0) }),
    ).sort((a, b) => b.total - a.total);
    return {
      run: () => applyTransformsToDataView(view, chain, options),
      verify: result => {
        expect(result.dataView.rows).toEqual(expected);
        expect(result.dataView.model).toEqual([
          { name: 'group', type: 'categorical' },
          { name: 'total', type: 'continuous' },
        ]);
      },
    };
  });
}

for (const width of [4, 32]) {
  for (const count of rowCounts) {
    for (const input of ['rows', 'DataView']) {
      dataBench('execution', input + '/sort', 'rows=' + count + ',width=' + width, () => {
        const extras = Object.fromEntries(Array.from({ length: width - 3 }, (_, i) => ['extra' + i, i]));
        const rows = makeRows(count).map(row => ({ ...row, ...extras }));
        const view = {
          rows,
          model: [...model, ...Object.keys(extras).map(name => ({ name, type: 'continuous' as const }))],
        };
        const options = prepareOptions();
        const operations: Array<IRDataTransform> = [{ kind: 'sort', params: { field: 'x' } }];
        return {
          run:
            input === 'rows'
              ? () => applyTransforms(rows, operations, options).rows
              : () => applyTransformsToDataView(view, operations, options).dataView.rows,
          verify: result => {
            expect(result).toHaveLength(rows.length);
            expect(result.every((row, index) => row.x === index)).toBe(true);
          },
        };
      });
    }
  }
}

dataBench('execution', 'DataView/空链', 'stages=0', () => {
  const view = { rows: makeRows(10000), model };
  return { run: () => applyTransformsToDataView(view), verify: result => expect(result.dataView).toBe(view) };
});
