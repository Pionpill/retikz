import type { IRScope, IRNode } from '@retikz/core';

import { createUpdateScene, createUpdateWorkload, updateChild } from '../reconcile/_update-workload';
import { defineCacheRow } from './_matrix';

for (const op of ['动画', '裁剪', '移动内部项', '移动边界项'] as const)
  defineCacheRow(
    'Scope',
    '子节点（另有两个固定支撑位）',
    op,
    op === '动画'
      ? '布局和裁剪均保留'
      : op === '裁剪'
        ? '仅布局保留'
        : op === '移动内部项'
          ? '包络不变，组布局保留'
          : '包络收缩，组布局失效',
    n => {
      const nodes = Array.from({ length: n }, (_, i): IRNode => ({ type: 'node', position: [i, 0] }));
      const low: IRNode = { type: 'node', position: [-100, -100] },
        high: IRNode = { type: 'node', position: [n + 100, 100] };
      const children = [low, ...nodes, high];
      const index = op === '移动边界项' ? children.length - 1 : 1 + Math.floor(n / 2);
      const props = {
        type: 'scope' as const,
        id: 'box',
        clip: { kind: 'rect' as const, params: { x: -200, y: -200, width: 2400, height: 500 } },
      };
      const next: Omit<IRScope, 'children'> =
        op === '动画'
          ? {
              ...props,
              animations: [
                {
                  property: 'opacity',
                  duration: 400,
                  keyframes: [
                    { at: 0, value: 0 },
                    { at: 1, value: 1 },
                  ],
                },
              ],
            }
          : op === '裁剪'
            ? { ...props, clip: { kind: 'rect', params: { ...props.clip.params, width: 20 } } }
            : props;
      const moved: IRNode = {
        ...children[index],
        position: op === '移动边界项' ? [n + 95, 95] : [Math.floor(n / 2), 5],
      };
      const local = op.startsWith('移动');
      const workload = createUpdateWorkload(
        [
          createUpdateScene([{ ...props, children }]),
          createUpdateScene([
            { ...next, children: local ? children.map((c, i) => (i === index ? moved : c)) : children },
          ]),
        ],
        (root, at) =>
          local
            ? [[updateChild(at([0]), index, moved)], [updateChild(at([0]), index, children[index])]]
            : [[updateChild(root, 0, next)], [updateChild(root, 0, props)]],
        1,
      );
      return {
        workload,
        observe(entries) {
          const entry = entries[0];
          if (entry.type !== 'scope') throw Error('Expected Scope');
          const v = entry.current!.compile!.value;
          return local
            ? { values: [v.layout.overall], hits: op === '移动内部项' ? 1 : 0 }
            : { values: [v.layout.overall, v.emit.clip], hits: op === '裁剪' ? 1 : 2 };
        },
      };
    },
    op === '动画',
  );
