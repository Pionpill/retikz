import { createDataLineageRecorder, readSourceIndex, tagSourceIndex } from '@retikz/data';
import { expect } from 'vitest';

import { rowCounts, dataBench, makeRows } from './_workloads';

for (const count of rowCounts) {
  dataBench('provenance', 'tagSourceIndex/无标记', 'rows=' + count, () => {
    const rows = makeRows(count);
    return {
      run: () => tagSourceIndex(rows),
      verify: result => {
        expect(result).toHaveLength(count);
        expect(result.every((row, index) => readSourceIndex(row) === index)).toBe(true);
        expect(readSourceIndex(rows[0])).toBeUndefined();
      },
    };
  });
  for (const mode of ['summary', 'full'] as const) {
    dataBench('provenance', '记录来源/' + mode, 'rows=' + count, () => {
      const rows = tagSourceIndex(makeRows(count));
      return {
        run: () => {
          const recorder = createDataLineageRecorder({ sourceIdentity: { mode, maxIndices: 20 } });
          recorder.recordSource(rows);
          return recorder.events;
        },
        verify: events => {
          expect(events).toHaveLength(1);
          expect(events[0]).toMatchObject({
            kind: 'source',
            rowCount: count,
            sourceIdentity: {
              count,
              mode,
              truncated: mode === 'summary',
              indices: Array.from({ length: mode === 'summary' ? 20 : count }, (_, i) => i),
            },
          });
        },
      };
    });
  }
}
