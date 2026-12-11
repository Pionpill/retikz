import type { IRNode } from '@retikz/core';
import { extensionShapeDefinitions } from '@retikz/extension';
import { Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type ShapeSample = Readonly<{
  label: string;
  shape: NonNullable<IRNode['shape']>;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  x: number;
  y: number;
}>;

const SAMPLES: ReadonlyArray<ShapeSample> = [
  {
    label: 'cross',
    shape: { type: 'cross', params: { width: 20 } },
    width: 66,
    height: 60,
    fill: '#dbeafe',
    stroke: '#2563eb',
    x: -165,
    y: -102,
  },
  {
    label: 'trapezoid',
    shape: { type: 'trapezoid', params: { shortSide: 'top', shortSideRatio: 0.65, cornerRadius: 4 } },
    width: 88,
    height: 50,
    fill: '#dcfce7',
    stroke: '#16a34a',
    x: 0,
    y: -102,
  },
  {
    label: 'parallelogram',
    shape: { type: 'parallelogram', params: { slantDirection: 'right', slantAngle: 68, cornerRadius: 4 } },
    width: 92,
    height: 48,
    fill: '#fef3c7',
    stroke: '#d97706',
    x: 165,
    y: -102,
  },
  {
    label: 'hexagon',
    shape: { type: 'hexagon', params: { shoulderDepth: 14, cornerRadius: 3 } },
    width: 96,
    height: 48,
    fill: '#ede9fe',
    stroke: '#7c3aed',
    x: -165,
    y: 0,
  },
  {
    label: 'cylinder',
    shape: { type: 'cylinder', params: { axis: 'vertical', capDepth: 9 } },
    width: 72,
    height: 58,
    fill: '#cffafe',
    stroke: '#0891b2',
    x: 0,
    y: 0,
  },
  {
    label: 'ellipticCapsule',
    shape: { type: 'ellipticCapsule', params: { axis: 'horizontal', capDepth: 14 } },
    width: 94,
    height: 44,
    fill: '#e0f2fe',
    stroke: '#0284c7',
    x: 165,
    y: 0,
  },
  {
    label: 'sector',
    shape: {
      type: 'sector',
      params: { innerRadius: 12, outerRadius: 34, startAngle: -145, endAngle: -35, cornerRadius: 3 },
    },
    width: 72,
    height: 52,
    fill: '#fce7f3',
    stroke: '#db2777',
    x: -165,
    y: 102,
  },
  {
    label: 'star',
    shape: { type: 'star', params: { points: 5, innerRadius: 14, outerRadius: 32, cornerRadius: 2 } },
    width: 68,
    height: 64,
    fill: '#ffedd5',
    stroke: '#ea580c',
    x: 0,
    y: 102,
  },
  {
    label: 'contour',
    shape: {
      type: 'contour',
      params: {
        points: [
          [-34, -22],
          [18, -22],
          [38, 0],
          [18, 22],
          [-34, 22],
          [-20, 0],
        ],
        cornerRadius: 3,
      },
    },
    width: 76,
    height: 48,
    fill: '#f1f5f9',
    stroke: '#475569',
    x: 165,
    y: 102,
  },
];

/** 展示全部 9 种扩展节点形状 */
const ShapeGalleryDemo: FC = () => (
  <Layout viewBox={{ x: -255, y: -158, width: 510, height: 326 }} compile={{ shapes: extensionShapeDefinitions }}>
    {SAMPLES.map(sample => (
      <Scope key={sample.label} position={[sample.x, sample.y]}>
        <Node
          position={[0, -6]}
          shape={sample.shape}
          layout={{ minimumSize: { width: sample.width, height: sample.height } }}
          style={{ fill: sample.fill, stroke: sample.stroke, strokeWidth: 1.5 }}
        />
        <Node position={[0, 42]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 11 }} fill="#334155">
            {sample.label}
          </Text>
        </Node>
      </Scope>
    ))}
  </Layout>
);

export default ShapeGalleryDemo;
