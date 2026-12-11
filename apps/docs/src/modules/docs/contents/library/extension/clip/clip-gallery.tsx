import type { IRClip } from '@retikz/core';
import { extensionClipDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type ClipSample = Readonly<{
  label: string;
  clip: IRClip;
  fill: string;
  stroke: string;
  stripe: string;
  x: number;
}>;

const SAMPLES: ReadonlyArray<ClipSample> = [
  {
    label: 'circle',
    clip: { kind: 'circle', params: { cx: 0, cy: 0, r: 28 } },
    fill: '#dbeafe',
    stroke: '#2563eb',
    stripe: '#93c5fd',
    x: -204,
  },
  {
    label: 'ellipse',
    clip: { kind: 'ellipse', params: { cx: 0, cy: 0, rx: 35, ry: 22 } },
    fill: '#dcfce7',
    stroke: '#16a34a',
    stripe: '#86efac',
    x: -102,
  },
  {
    label: 'polygon',
    clip: {
      kind: 'polygon',
      params: {
        points: [
          [0, -30],
          [34, -6],
          [20, 28],
          [-20, 28],
          [-34, -6],
        ],
      },
    },
    fill: '#fef3c7',
    stroke: '#d97706',
    stripe: '#fcd34d',
    x: 0,
  },
  {
    label: 'path',
    clip: {
      kind: 'path',
      params: {
        fillRule: 'evenodd',
        commands: [
          { kind: 'move', to: [-30, -24] },
          { kind: 'quad', control: [0, -38], to: [30, -24] },
          { kind: 'line', to: [30, 24] },
          { kind: 'quad', control: [0, 38], to: [-30, 24] },
          { kind: 'close' },
          { kind: 'move', to: [12, 0] },
          { kind: 'arc', center: [0, 0], radius: 12, startAngle: 0, endAngle: 360 },
          { kind: 'close' },
        ],
      },
    },
    fill: '#ede9fe',
    stroke: '#7c3aed',
    stripe: '#c4b5fd',
    x: 102,
  },
  {
    label: 'compound',
    clip: {
      kind: 'compound',
      params: {
        fillRule: 'evenodd',
        children: [
          { kind: 'circle', params: { cx: -11, cy: 0, r: 22 } },
          { kind: 'circle', params: { cx: 11, cy: 0, r: 22 } },
        ],
      },
    },
    fill: '#cffafe',
    stroke: '#0891b2',
    stripe: '#67e8f9',
    x: 204,
  },
];

/** 展示全部 5 种扩展裁剪区域效果 */
const ClipGalleryDemo: FC = () => (
  <Layout viewBox={{ x: -265, y: -64, width: 530, height: 142 }} compile={{ clips: extensionClipDefinitions }}>
    {SAMPLES.map(sample => (
      <Scope key={sample.label} position={[sample.x, -8]}>
        <Node
          position={[0, 0]}
          layout={{ minimumSize: { width: 78, height: 64 } }}
          style={{ fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 1, dashPattern: [3, 3] }}
        />
        <Scope clip={sample.clip}>
          <Node
            position={[0, 0]}
            layout={{ minimumSize: { width: 78, height: 64 } }}
            style={{ fill: sample.fill, stroke: sample.stroke, strokeWidth: 1.5 }}
          />
          {[-24, -8, 8, 24].map(offset => (
            <Draw
              key={offset}
              way={[
                [offset - 22, -34],
                [offset + 22, 34],
              ]}
              style={{ stroke: sample.stripe, strokeWidth: 3, opacity: 0.65 }}
            />
          ))}
        </Scope>
        <Node position={[0, 50]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 11 }} fill="#334155">
            {sample.label}
          </Text>
        </Node>
      </Scope>
    ))}
  </Layout>
);

export default ClipGalleryDemo;
