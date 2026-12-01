import { definePattern } from '@retikz/core';
import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

/**
 * 自定义 pattern motif：十字（cross）图案，与内置 lines / dots / grid 不同。
 * emit 在局部 tile 坐标系（0..size）产 ScenePrimitive；color / strokeWidth 来自 ctx（size 来自 spec.size ?? defaultSize）。
 */
const cross = definePattern({
  name: 'cross',
  defaultSize: 12,
  emit: ({ size, color, strokeWidth }) => {
    const lw = strokeWidth ?? 1.5;
    const c = size / 2;

    return [
      {
        type: 'path',
        commands: [
          { kind: 'move', to: [c, 2] },
          { kind: 'line', to: [c, size - 2] },
        ],
        stroke: color,
        strokeWidth: lw,
      },
      {
        type: 'path',
        commands: [
          { kind: 'move', to: [2, c] },
          { kind: 'line', to: [size - 2, c] },
        ],
        stroke: color,
        strokeWidth: lw,
      },
    ];
  },
});

const Demo: FC = () => (
  <Layout compile={{ patterns: [cross] }}>
    <Node
      id="a"
      position={[0, 0]}
      style={{ fill: { kind: 'pattern', shape: 'cross', color: 'darkorange' }, stroke: 'darkorange' }}
      layout={{ minimumSize: { width: 140, height: 90 } }}
    />
  </Layout>
);

export default Demo;
