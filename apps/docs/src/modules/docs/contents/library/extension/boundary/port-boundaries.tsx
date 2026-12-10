import type { IRBoundary } from '@retikz/core';
import { extensionBoundaryDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type BoundarySample = Readonly<{
  id: string;
  label: string;
  boundary: IRBoundary;
  x: number;
  y: number;
}>;

const SAMPLES: ReadonlyArray<BoundarySample> = [
  { id: 'cardinal', label: 'cardinal', boundary: 'cardinal', x: -170, y: -55 },
  {
    id: 'h-ports',
    label: 'horizontalPorts',
    boundary: { type: 'horizontalPorts', params: { bias: 0.35 } },
    x: 0,
    y: -55,
  },
  {
    id: 'v-ports',
    label: 'verticalPorts',
    boundary: { type: 'verticalPorts', params: { bias: -0.35 } },
    x: 170,
    y: -55,
  },
  { id: 'compass', label: 'compass', boundary: 'compass', x: -85, y: 65 },
  {
    id: 'side-ports',
    label: 'sidePorts',
    boundary: { type: 'sidePorts', params: { count: 3, sides: ['left', 'right'] } },
    x: 85,
    y: 65,
  },
];

const RAYS: ReadonlyArray<readonly [number, number]> = [
  [-62, -32],
  [62, -32],
  [62, 32],
  [-62, 32],
  [0, -48],
  [0, 48],
];

/** 展示 5 种端口约束类连接面的连线吸附行为 */
const PortBoundariesDemo: FC = () => (
  <Layout
    viewBox={{ x: -260, y: -120, width: 520, height: 250 }}
    compile={{ boundaries: extensionBoundaryDefinitions }}
  >
    {SAMPLES.map(sample => (
      <Scope key={sample.id} position={[sample.x, sample.y]}>
        <Node
          id={sample.id}
          position={[0, 0]}
          boundary={sample.boundary}
          layout={{ minimumSize: { width: 84, height: 38 } }}
          style={{ fill: '#eff6ff', stroke: '#2563eb', strokeWidth: 1.5 }}
        >
          <Text font={{ size: 11 }}>{sample.label}</Text>
        </Node>
        {RAYS.map(([rx, ry], index) => (
          <Draw
            key={`${sample.id}-${index}`}
            way={[[rx, ry], { id: sample.id }]}
            arrow={{ end: { shape: 'stealth', scale: 0.85, color: '#2563eb' } }}
            style={{ stroke: '#94a3b8', strokeWidth: 1.25 }}
          />
        ))}
      </Scope>
    ))}
  </Layout>
);

export default PortBoundariesDemo;
