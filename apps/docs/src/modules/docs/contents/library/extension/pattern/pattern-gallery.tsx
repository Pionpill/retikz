import type { IRPatternPaint } from '@retikz/core';
import { extensionPatternDefinitions } from '@retikz/extension';
import { Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

type PatternSample = Readonly<{
  name: string;
  paint: IRPatternPaint;
}>;

const SAMPLES: ReadonlyArray<PatternSample> = [
  {
    name: 'checkerboard',
    paint: { kind: 'pattern', shape: 'checkerboard', size: 8, color: '#93c5fd', background: '#eff6ff' },
  },
  { name: 'bricks', paint: { kind: 'pattern', shape: 'bricks', size: 8, color: '#ea580c', background: '#fff7ed' } },
  {
    name: 'staggeredDots',
    paint: { kind: 'pattern', shape: 'staggeredDots', size: 12, color: '#2563eb', background: '#eff6ff' },
  },
  { name: 'stars', paint: { kind: 'pattern', shape: 'stars', size: 14, color: '#d97706', background: '#fffbeb' } },
  {
    name: 'honeycomb',
    paint: { kind: 'pattern', shape: 'honeycomb', size: 14, color: '#0f766e', background: '#f0fdfa' },
  },
  { name: 'waves', paint: { kind: 'pattern', shape: 'waves', size: 14, color: '#0284c7', background: '#f0f9ff' } },
  { name: 'chevron', paint: { kind: 'pattern', shape: 'chevron', size: 12, color: '#7c3aed', background: '#f5f3ff' } },
  {
    name: 'triangles',
    paint: { kind: 'pattern', shape: 'triangles', size: 12, color: '#16a34a', background: '#f0fdf4' },
  },
  { name: 'crosses', paint: { kind: 'pattern', shape: 'crosses', size: 12, color: '#dc2626', background: '#fef2f2' } },
];

/** 3x3 网格展示全部 9 种扩展填充图案 */
const PatternGalleryDemo: FC = () => (
  <Layout viewBox={{ x: -240, y: -145, width: 480, height: 295 }} compile={{ patterns: extensionPatternDefinitions }}>
    {SAMPLES.map((sample, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = (col - 1) * 155;
      const y = (row - 1) * 95 - 6;
      return [
        <Node
          key={`node-${sample.name}`}
          position={[x, y]}
          layout={{ minimumSize: { width: 120, height: 56 } }}
          style={{ fill: sample.paint, stroke: '#94a3b8', strokeWidth: 1.25 }}
        />,
        <Node key={`text-${sample.name}`} position={[x, y + 40]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 11 }} fill="#334155">
            {sample.name}
          </Text>
        </Node>,
      ];
    })}
  </Layout>
);

export default PatternGalleryDemo;
