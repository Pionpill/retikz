import { sidePortsBoundaryDefinition } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './side-ports-playground.controls';

export { createPreviewControlContract } from './side-ports-playground.controls';
export const previewControls = previewControlContract.controls;

const SIDES_MAP = {
  all: ['top', 'right', 'bottom', 'left'],
  horizontal: ['left', 'right'],
  vertical: ['top', 'bottom'],
} as const;

const HORIZONTAL_RAYS: ReadonlyArray<readonly [number, number]> = [
  [-118, -38],
  [-124, -14],
  [-124, 14],
  [-118, 38],
  [118, -38],
  [124, -14],
  [124, 14],
  [118, 38],
];

const VERTICAL_RAYS: ReadonlyArray<readonly [number, number]> = [
  [-52, -64],
  [-18, -68],
  [18, -68],
  [52, -64],
  [-52, 64],
  [-18, 68],
  [18, 68],
  [52, 64],
];

const ALL_RAYS: ReadonlyArray<readonly [number, number]> = [...HORIZONTAL_RAYS, ...VERTICAL_RAYS];

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const rawSides = String(values.sides);
  const sides = rawSides === 'all' || rawSides === 'vertical' ? SIDES_MAP[rawSides] : SIDES_MAP.horizontal;
  const rays = rawSides === 'all' ? ALL_RAYS : rawSides === 'vertical' ? VERTICAL_RAYS : HORIZONTAL_RAYS;
  const gap = Number(values.gap);

  return (
    <Layout
      viewBox={{ x: -150, y: -82, width: 300, height: 164 }}
      compile={{ boundaries: [sidePortsBoundaryDefinition] }}
    >
      {gap > 0 && (
        <Node
          position={[0, 0]}
          layout={{ minimumSize: { width: 108 + gap * 2, height: 52 + gap * 2 } }}
          style={{ fill: 'none', stroke: '#7dd3fc', strokeWidth: 1.2, dashPattern: [3, 3] }}
        />
      )}
      <Node
        id="bus"
        position={[0, 0]}
        boundary={{
          type: 'sidePorts',
          params: {
            count: Number(values.count),
            sides: [...sides],
            gap,
          },
        }}
        layout={{ minimumSize: { width: 108, height: 52 } }}
        style={{ fill: '#f0f9ff', stroke: '#0284c7', strokeWidth: 1.5 }}
      >
        <Text font={{ size: 12 }} fill="#1e293b">
          sidePorts
        </Text>
      </Node>
      {rays.map(([rx, ry], index) => (
        <Draw
          key={`${rawSides}-${index}`}
          way={[[rx, ry], { id: 'bus' }]}
          arrow={{ end: { shape: 'stealth', scale: 0.8, color: '#0284c7' } }}
          style={{ stroke: '#94a3b8', strokeWidth: 1.2 }}
        />
      ))}
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** sidePorts 连接面参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
