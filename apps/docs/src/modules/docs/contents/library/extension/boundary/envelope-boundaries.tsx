import type { IRBoundary } from '@retikz/core';
import { extensionBoundaryDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type EnvelopeSample = Readonly<{
  id: string;
  label: string;
  boundary: IRBoundary;
  x: number;
  y: number;
}>;

const SAMPLES: ReadonlyArray<EnvelopeSample> = [
  {
    id: 'capsule',
    label: 'capsule',
    boundary: { type: 'capsule', params: { fit: 'bounds', gap: 4 } },
    x: -125,
    y: -52,
  },
  {
    id: 'rounded',
    label: 'roundedRect',
    boundary: { type: 'roundedRect', params: { radius: 14, gap: 4 } },
    x: 125,
    y: -52,
  },
  {
    id: 'padded',
    label: 'paddedRect',
    boundary: { type: 'paddedRect', params: { top: 10, right: 14, bottom: 4, left: 4 } },
    x: -125,
    y: 58,
  },
  { id: 'center', label: 'center', boundary: 'center', x: 125, y: 58 },
];

const RAYS: ReadonlyArray<readonly [number, number]> = [
  [-72, -32],
  [72, -32],
  [72, 32],
  [-72, 32],
  [-78, 0],
  [78, 0],
];

/** 展示 4 种包络与中心点连接面的连线截断行为 */
const EnvelopeBoundariesDemo: FC = () => (
  <Layout
    viewBox={{ x: -245, y: -115, width: 490, height: 235 }}
    compile={{ boundaries: extensionBoundaryDefinitions }}
  >
    {SAMPLES.map(sample => (
      <Scope key={sample.id} position={[sample.x, sample.y]}>
        <Node
          id={sample.id}
          position={[0, 0]}
          boundary={sample.boundary}
          layout={{ minimumSize: { width: 88, height: 38 } }}
          style={{ fill: '#f0fdf4', stroke: '#16a34a', strokeWidth: 1.5 }}
        >
          <Text font={{ size: 11 }}>{sample.label}</Text>
        </Node>
        {RAYS.map(([rx, ry], index) => (
          <Draw
            key={`${sample.id}-${index}`}
            way={[[rx, ry], { id: sample.id }]}
            arrow={{ end: { shape: 'stealth', scale: 0.85, color: '#16a34a' } }}
            style={{ stroke: '#94a3b8', strokeWidth: 1.25 }}
          />
        ))}
      </Scope>
    ))}
  </Layout>
);

export default EnvelopeBoundariesDemo;
