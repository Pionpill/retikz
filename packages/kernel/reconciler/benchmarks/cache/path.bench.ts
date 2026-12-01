import type { IRPathBase, IRStep } from '@retikz/core';

import { defineCacheRow, replaceRoot } from './_matrix';

for (const axis of ['路径线段', '路径标记', '打断标签'] as const) {
  const ops =
    axis === '路径线段'
      ? (['换色', '移动端点'] as const)
      : axis === '路径标记'
        ? (['移动标记'] as const)
        : (['标签改字'] as const);
  for (const op of ops)
    defineCacheRow(
      'Path',
      axis,
      op,
      op === '换色'
        ? '主体布局保留'
        : op === '移动端点'
          ? '几何重算'
          : op === '移动标记'
            ? '标记局部内容保留'
            : '未变标签测量',
      n => {
        const count = axis === '路径线段' ? n : 1;
        const steps: Array<IRStep> = [
          { type: 'step', kind: 'move', to: [0, 0] },
          ...Array.from({ length: count }, (_, i): IRStep => ({
            type: 'step',
            kind: 'line',
            to: [((i + 1) * 10000) / count, i % 2],
          })),
        ];
        const path: IRPathBase = { type: 'path', style: { stroke: 'red' }, children: steps };
        if (axis === '路径标记')
          path.marks = Array.from({ length: n }, (_, i) => ({ shape: 'star', pos: (i + 0.5) / n }));
        const labels =
          axis === '打断标签'
            ? Array.from({ length: n }, (_, i) => ({ text: 'L', position: (i + 0.5) / n, interrupt: true }))
            : undefined;
        if (labels) path.label = labels;
        const mid = Math.floor(n / 2);
        const next: IRPathBase =
          op === '换色'
            ? { ...path, style: { stroke: 'blue' } }
            : op === '移动端点'
              ? { ...path, children: [...steps.slice(0, -1), { type: 'step', kind: 'line', to: [10000, 20] }] }
              : op === '移动标记'
                ? { ...path, marks: path.marks!.map((m, i) => (i === mid ? { ...m, pos: (i + 0.75) / n } : m)) }
                : { ...path, label: labels!.map((l, i) => (i === mid ? { ...l, text: 'longer' } : l)) };
        return {
          workload: replaceRoot({ type: 'scene', version: 1, children: [path] }, 0, next),
          observe(entries) {
            const entry = entries[0];
            if (entry.type !== 'path') throw Error('Expected Path');
            const stroke = entry.current!.compile!.value.stroke!;
            if (op === '标签改字') return { values: stroke.layout!.labels!.host!.map(l => l.measurement), hits: n - 1 };
            if (op === '移动标记') return { values: stroke.emit!.marks!.map(m => m.content), hits: n };
            return {
              values: [op === '换色' ? stroke.layout!.body : stroke.layout!.geometry],
              hits: op === '换色' ? 1 : 0,
            };
          },
        };
      },
      op === ops[0],
    );
}
