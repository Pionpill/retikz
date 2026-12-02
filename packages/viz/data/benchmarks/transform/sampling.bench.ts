import { readSourceIndices, tagSourceIndex } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows, prepareTransform } from '../_workloads';

for (const count of rowCounts) {
  for (const samples of [16, 64, 256]) {
    for (const kind of ['smooth', 'density'] as const) {
      for (const tagged of kind === 'smooth' && samples === 64 ? [false, true] : [false]) {
        dataBench('transform', kind, `rows=${count},groups=10,samples=${samples},tagged=${tagged}`, () => {
          const input = makeRows(count);
          const rows = tagged ? tagSourceIndex(input) : input;
          const extent = [0, count - 1];
          const params = { extent, sampleCount: samples, groupBy: ['group'], xAs: 'position' };
          const apply = prepareTransform(
            kind === 'smooth'
              ? { kind, params: { ...params, x: 'x', y: 'y', yAs: 'estimate' } }
              : {
                  kind,
                  params: { ...params, field: 'x', densityAs: 'estimate', bandwidth: { kind: 'value', value: 10 } },
                },
          );
          const members = input.filter(row => row.group === 'g0');
          const densityAtZero =
            members.reduce((sum, row) => sum + Math.exp(-0.5 * (row.x / 10) ** 2), 0) /
            (10 * Math.sqrt(2 * Math.PI) * members.length);
          return {
            run: () => apply(rows),
            verify: result => {
              expect(result).toHaveLength(10 * samples);
              expect(result[0]).toMatchObject({ group: 'g0', position: 0 });
              expect(result[0].estimate).toBeCloseTo(kind === 'smooth' ? 1 : densityAtZero, 8);
              expect(result[samples - 1].position).toBe(count - 1);
              if (kind === 'smooth') expect(result[samples - 1].estimate).toBeCloseTo(2 * count - 1, 6);
              expect(readSourceIndices(result[0])).toEqual(tagged ? members.map((_, i) => i * 10) : undefined);
            },
          };
        });
      }
    }
  }
}
