import type { IRCoordinate, IRPathBase } from '@retikz/core';

import { defineCacheRow, replaceRoot } from './_matrix';

for (const moved of [false, true])
  defineCacheRow(
    'Coordinate',
    '引用路径',
    moved ? '移动坐标' : '等值坐标',
    moved ? '位置和消费者几何失效' : '位置和消费者几何保留',
    n => {
      const point: IRCoordinate = { type: 'coordinate', id: 'point', position: [0, 0] };
      const consumers = Array.from({ length: n }, (_, i): IRPathBase => ({
        type: 'path',
        children: [
          { type: 'step', kind: 'move', to: [i + 1, 10] },
          { type: 'step', kind: 'line', to: { id: 'point' } },
        ],
      }));
      return {
        workload: replaceRoot(
          { type: 'scene', version: 1, children: [point, ...consumers] },
          0,
          { ...point, position: moved ? [5, 0] : [0, 0] },
          !moved,
        ),
        observe(entries) {
          const values = entries.map(entry => {
            if (entry.type === 'coordinate') return entry.current!.compile!.value;
            if (entry.type === 'path') return entry.current!.compile!.value.stroke!.layout!.geometry;
            throw Error('Unexpected consumer');
          });
          return { values, hits: moved ? 0 : n + 1 };
        },
      };
    },
    !moved,
  );
