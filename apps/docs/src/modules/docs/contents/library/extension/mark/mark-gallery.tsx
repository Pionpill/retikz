import type { IRPathMark } from '@retikz/core';
import { extensionMarkDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type MarkGalleryItem = Readonly<{
  label: string;
  mark: Omit<IRPathMark, 'pos'>;
  x: number;
  y: number;
}>;

const ITEMS: ReadonlyArray<MarkGalleryItem> = [
  // Row 1: scientific symbols
  { label: 'oplus', mark: { shape: 'oplus', scale: 1.5, color: '#2563eb' }, x: -196, y: -76 },
  { label: 'otimes', mark: { shape: 'otimes', scale: 1.5, color: '#2563eb' }, x: -98, y: -76 },
  { label: 'asterisk', mark: { shape: 'asterisk', scale: 1.5, color: '#0f766e' }, x: 0, y: -76 },
  { label: 'dash', mark: { shape: 'dash', scale: 1.5, color: '#0f766e' }, x: 98, y: -76 },
  { label: 'openStar', mark: { shape: 'openStar', scale: 1.5, color: '#d97706' }, x: 196, y: -76 },
  // Row 2: centered polygons & half-circle
  { label: 'triangle', mark: { shape: 'triangle', scale: 1.5, color: '#2563eb' }, x: -196, y: 0 },
  { label: 'openTriangle', mark: { shape: 'openTriangle', scale: 1.5, color: '#2563eb' }, x: -98, y: 0 },
  { label: 'pentagon', mark: { shape: 'pentagon', scale: 1.5, color: '#7c3aed' }, x: 0, y: 0 },
  { label: 'openPentagon', mark: { shape: 'openPentagon', scale: 1.5, color: '#7c3aed' }, x: 98, y: 0 },
  {
    label: 'halfCircle',
    mark: { shape: 'halfCircle', scale: 1.5, color: '#0891b2', params: { side: 'left' } },
    x: 196,
    y: 0,
  },
  // Row 3: bullseye & path-along engineering marks
  { label: 'bullseye', mark: { shape: 'bullseye', scale: 1.5, color: '#dc2626' }, x: -165, y: 76 },
  {
    label: 'ticks',
    mark: { shape: 'ticks', scale: 1.5, color: '#0f766e', params: { count: 2, angle: 20 } },
    x: -55,
    y: 76,
  },
  {
    label: 'chevrons',
    mark: { shape: 'chevrons', scale: 1.5, color: '#ea580c', params: { count: 2 } },
    x: 55,
    y: 76,
  },
  {
    label: 'breakMark',
    mark: { shape: 'breakMark', scale: 1.55, color: '#7c3aed', params: { style: 'wave' } },
    x: 165,
    y: 76,
  },
];

/** 展示全部 14 种扩展路径标记 */
const MarkGalleryDemo: FC = () => (
  <Layout viewBox={{ x: -260, y: -115, width: 520, height: 245 }} compile={{ marks: extensionMarkDefinitions }}>
    {ITEMS.map(item => (
      <Scope key={item.label} position={[item.x, item.y]}>
        <Draw
          way={[
            [-32, -8],
            [32, -8],
          ]}
          marks={[{ pos: 0.5, ...item.mark }]}
          style={{ stroke: '#cbd5e1', strokeWidth: 1.5 }}
        />
        <Node position={[0, 18]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 10.5 }} fill="#475569">
            {item.label}
          </Text>
        </Node>
      </Scope>
    ))}
  </Layout>
);

export default MarkGalleryDemo;
