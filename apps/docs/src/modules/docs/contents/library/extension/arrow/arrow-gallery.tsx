import { extensionArrowDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

type ArrowSample = Readonly<{
  name: string;
  color: string;
}>;

const SAMPLES: ReadonlyArray<ArrowSample> = [
  { name: 'diamond', color: '#2563eb' },
  { name: 'openDiamond', color: '#2563eb' },
  { name: 'kite', color: '#0f766e' },
  { name: 'openKite', color: '#0f766e' },
  { name: 'square', color: '#7c3aed' },
  { name: 'openSquare', color: '#7c3aed' },
  { name: 'straightBarb', color: '#ea580c' },
  { name: 'bar', color: '#0284c7' },
  { name: 'crowFoot', color: '#dc2626' },
];

/** 3x3 网格展示全部 9 种扩展箭头 */
const ArrowGalleryDemo: FC = () => (
  <Layout viewBox={{ x: -240, y: -115, width: 480, height: 235 }} compile={{ arrows: extensionArrowDefinitions }}>
    {SAMPLES.map((sample, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = (col - 1) * 155;
      const y = (row - 1) * 74 - 6;
      return [
        <Draw
          key={`arrow-${sample.name}`}
          way={[
            [x - 48, y],
            [x + 48, y],
          ]}
          arrow={{ end: { shape: sample.name, scale: 1.35, color: sample.color } }}
          style={{ stroke: '#94a3b8', strokeWidth: 1.75 }}
        />,
        <Node key={`label-${sample.name}`} position={[x, y + 24]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 11 }} fill="#334155">
            {sample.name}
          </Text>
        </Node>,
      ];
    })}
  </Layout>
);

export default ArrowGalleryDemo;
