import type { IRBoundary } from '@retikz/core';
import { extensionBoundaryDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type DashedGuide = Readonly<{
  x?: number;
  y?: number;
  width: number;
  height: number;
  cornerRadius?: number;
  stroke: string;
}>;

type BoundarySample = Readonly<{
  id: string;
  label: string;
  boundary: IRBoundary;
  fill: string;
  stroke: string;
  x: number;
  y: number;
  rays: ReadonlyArray<readonly [number, number]>;
  guide?: DashedGuide;
  centerDot?: boolean;
}>;

const NODE_W = 76;
const NODE_H = 36;

const SAMPLES: ReadonlyArray<BoundarySample> = [
  {
    id: 'cardinal',
    label: 'cardinal',
    boundary: 'cardinal',
    fill: '#eff6ff',
    stroke: '#2563eb',
    x: -185,
    y: -112,
    rays: [
      [-68, -22],
      [-68, 22],
      [68, -22],
      [68, 22],
      [-16, -42],
      [16, -42],
      [-16, 42],
      [16, 42],
    ],
  },
  {
    id: 'h-ports',
    label: 'horizontalPorts',
    boundary: { type: 'horizontalPorts', params: { bias: 0.45 } },
    fill: '#eff6ff',
    stroke: '#2563eb',
    x: 0,
    y: -112,
    rays: [
      [-70, -28],
      [-74, 0],
      [-70, 28],
      [70, -28],
      [74, 0],
      [70, 28],
    ],
  },
  {
    id: 'v-ports',
    label: 'verticalPorts',
    boundary: { type: 'verticalPorts', params: { bias: -0.45 } },
    fill: '#eff6ff',
    stroke: '#2563eb',
    x: 185,
    y: -112,
    rays: [
      [-34, -42],
      [0, -45],
      [34, -42],
      [-34, 42],
      [0, 45],
      [34, 42],
    ],
  },
  {
    id: 'compass',
    label: 'compass',
    boundary: 'compass',
    fill: '#f0f9ff',
    stroke: '#0284c7',
    x: -185,
    y: 0,
    rays: [
      [-68, -32],
      [0, -44],
      [68, -32],
      [72, 0],
      [68, 32],
      [0, 44],
      [-68, 32],
      [-72, 0],
    ],
  },
  {
    id: 'side-ports',
    label: 'sidePorts',
    boundary: { type: 'sidePorts', params: { count: 3, sides: ['left', 'right'] } },
    fill: '#f0f9ff',
    stroke: '#0284c7',
    x: 0,
    y: 0,
    rays: [
      [-72, -22],
      [-74, 0],
      [-72, 22],
      [72, -22],
      [74, 0],
      [72, 22],
    ],
  },
  {
    id: 'capsule',
    label: 'capsule',
    boundary: { type: 'capsule', params: { fit: 'bounds', gap: 6 } },
    fill: '#f0fdf4',
    stroke: '#16a34a',
    x: 185,
    y: 0,
    rays: [
      [-68, -34],
      [0, -46],
      [68, -34],
      [74, 0],
      [68, 34],
      [0, 46],
      [-68, 34],
      [-74, 0],
    ],
    guide: { width: NODE_W + 12, height: NODE_H + 12, cornerRadius: (NODE_H + 12) / 2, stroke: '#4ade80' },
  },
  {
    id: 'rounded',
    label: 'roundedRect',
    boundary: { type: 'roundedRect', params: { radius: 14, gap: 6 } },
    fill: '#f0fdf4',
    stroke: '#16a34a',
    x: -185,
    y: 112,
    rays: [
      [-68, -34],
      [0, -46],
      [68, -34],
      [74, 0],
      [68, 34],
      [0, 46],
      [-68, 34],
      [-74, 0],
    ],
    guide: { width: NODE_W + 12, height: NODE_H + 12, cornerRadius: 14, stroke: '#4ade80' },
  },
  {
    id: 'padded',
    label: 'paddedRect',
    boundary: { type: 'paddedRect', params: { top: 10, right: 16, bottom: 4, left: 4 } },
    fill: '#f0fdf4',
    stroke: '#0f766e',
    x: 0,
    y: 112,
    rays: [
      [-68, -36],
      [6, -46],
      [76, -36],
      [78, -3],
      [76, 36],
      [6, 44],
      [-68, 36],
      [-72, -3],
    ],
    guide: { x: 6, y: -3, width: NODE_W + 20, height: NODE_H + 14, stroke: '#2dd4bf' },
  },
  {
    id: 'center',
    label: 'center',
    boundary: 'center',
    fill: '#faf5ff',
    stroke: '#7c3aed',
    x: 185,
    y: 112,
    rays: [
      [-68, -30],
      [0, -42],
      [68, -30],
      [68, 30],
      [0, 42],
      [-68, 30],
    ],
    centerDot: true,
  },
];

/** 展示全部 9 种扩展连接面的连线吸附与截断效果 */
const BoundaryGalleryDemo: FC = () => (
  <Layout
    viewBox={{ x: -280, y: -172, width: 560, height: 356 }}
    compile={{ boundaries: extensionBoundaryDefinitions }}
  >
    {SAMPLES.map(sample => (
      <Scope key={sample.id} position={[sample.x, sample.y]}>
        {sample.guide && (
          <Node
            position={[sample.guide.x ?? 0, (sample.guide.y ?? 0) - 6]}
            shape={
              sample.guide.cornerRadius !== undefined
                ? { type: 'rectangle', params: { cornerRadius: sample.guide.cornerRadius } }
                : 'rectangle'
            }
            layout={{ minimumSize: { width: sample.guide.width, height: sample.guide.height } }}
            style={{ fill: 'none', stroke: sample.guide.stroke, strokeWidth: 1.2, dashPattern: [3, 3] }}
          />
        )}
        <Node
          id={sample.id}
          position={[0, -6]}
          boundary={sample.boundary}
          layout={{ minimumSize: { width: NODE_W, height: NODE_H } }}
          style={{ fill: sample.fill, stroke: sample.stroke, strokeWidth: 1.5 }}
        />
        {sample.rays.map(([rx, ry], index) => (
          <Draw
            key={`${sample.id}-${index}`}
            way={[[rx, ry - 6], { id: sample.id }]}
            arrow={{ end: { shape: 'stealth', scale: 0.78, color: sample.stroke } }}
            style={{ stroke: '#94a3b8', strokeWidth: 1.2 }}
          />
        ))}
        {sample.centerDot && (
          <Node
            position={[0, -6]}
            shape="circle"
            layout={{ minimumSize: { width: 6, height: 6 } }}
            style={{ fill: sample.stroke, stroke: '#ffffff', strokeWidth: 1 }}
          />
        )}
        <Node position={[0, 48]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 11 }} fill="#334155">
            {sample.label}
          </Text>
        </Node>
      </Scope>
    ))}
  </Layout>
);

export default BoundaryGalleryDemo;
