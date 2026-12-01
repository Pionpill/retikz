import type { IRNode, IRScene } from '@retikz/core';

import { defineCacheRow, replaceRoot } from './_matrix';

for (const axis of ['背景节点', '节点标签'] as const) {
  const operations =
    axis === '背景节点' ? (['换色', '移动', '正文改字'] as const) : (['换色', '标签改字', '标签换边'] as const);
  for (const op of operations)
    defineCacheRow(
      'Node',
      axis,
      op,
      op === '正文改字'
        ? '主体测量失效'
        : op === '移动'
          ? '主体测量不变'
          : axis === '背景节点'
            ? '整体布局不变'
            : '未变标签绘制',
      n => {
        const make = (i: number): IRNode => ({
          type: 'node',
          position: [i, 0],
          text: 'body',
          style: { fill: 'red' },
          label:
            axis === '节点标签' ? Array.from({ length: n }, (_, j) => ({ text: 'L' + j, position: 'top' })) : undefined,
        });
        const children = Array.from({ length: axis === '背景节点' ? n : 1 }, (_, i) => make(i));
        const index = Math.floor(children.length / 2);
        const node = children[index];
        const next: IRNode =
          op === '换色'
            ? { ...node, style: { fill: 'blue' } }
            : op === '移动'
              ? { ...node, position: [index, 10] }
              : op === '正文改字'
                ? { ...node, text: 'changed body' }
                : {
                    ...node,
                    label: Array.from({ length: n }, (_, i) => ({
                      text: op === '标签改字' && i === Math.floor(n / 2) ? 'changed' : 'L' + i,
                      position: op === '标签换边' && i === Math.floor(n / 2) ? 'bottom' : 'top',
                    })),
                  };
        const scene: IRScene = { type: 'scene', version: 1, children };
        return {
          workload: replaceRoot(scene, index, next),
          observe(entries) {
            const entry = entries[index];
            if (entry.type !== 'node') throw Error('Expected Node');
            const value = entry.current!.compile!.value;
            if (axis === '背景节点')
              return {
                values: [op === '换色' ? value.layout.overall : value.layout.content],
                hits: op === '正文改字' ? 0 : 1,
              };
            return { values: value.emit.labels!.map(l => l.overall), hits: op === '换色' ? n : n - 1 };
          },
        };
      },
      op === '换色',
    );
}
