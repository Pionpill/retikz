import type { IRAnimationTrack } from '@retikz/core';
import { blink, flash, grow, growUp, pulse, spin, wiggle } from '@retikz/extension';
import { Layout, Node, Scope, Text } from '@retikz/react';
import type { FC } from 'react';

type AnimationSample = Readonly<{
  label: string;
  track: IRAnimationTrack;
  fill: string;
  stroke: string;
  x: number;
  y: number;
}>;

const SAMPLES: ReadonlyArray<AnimationSample> = [
  { label: 'grow', track: grow({ duration: 600 }), fill: '#dbeafe', stroke: '#2563eb', x: -174, y: -48 },
  { label: 'growUp', track: growUp({ duration: 600 }), fill: '#dcfce7', stroke: '#16a34a', x: -58, y: -48 },
  { label: 'pulse', track: pulse({ peak: 1.2, duration: 1000 }), fill: '#fef3c7', stroke: '#d97706', x: 58, y: -48 },
  { label: 'spin', track: spin({ duration: 1600 }), fill: '#ede9fe', stroke: '#7c3aed', x: 174, y: -48 },
  {
    label: 'flash',
    track: flash({ dim: 0.15, duration: 400, iterations: 2 }),
    fill: '#fce7f3',
    stroke: '#db2777',
    x: -116,
    y: 48,
  },
  {
    label: 'blink',
    track: blink({ dim: 0.15, duration: 900 }),
    fill: '#cffafe',
    stroke: '#0891b2',
    x: 0,
    y: 48,
  },
  {
    label: 'wiggle',
    track: wiggle({ angle: 10, duration: 500, iterations: 3 }),
    fill: '#ffedd5',
    stroke: '#ea580c',
    x: 116,
    y: 48,
  },
];

/** 展示全部 7 种扩展动画预设效果 */
const AnimationGalleryDemo: FC = () => (
  <Layout viewBox={{ x: -245, y: -96, width: 490, height: 204 }}>
    {SAMPLES.map(sample => (
      <Scope key={sample.label} position={[sample.x, sample.y]}>
        <Node
          position={[0, -6]}
          layout={{ minimumSize: { width: 64, height: 38 } }}
          style={{ fill: 'none', stroke: '#cbd5e1', strokeWidth: 1, dashPattern: [3, 3] }}
        />
        <Node
          position={[0, -6]}
          layout={{ minimumSize: { width: 64, height: 38 } }}
          style={{ fill: sample.fill, stroke: sample.stroke, strokeWidth: 1.5 }}
          animations={[sample.track]}
        >
          <Text font={{ size: 10.5 }} fill="#1e293b">
            {sample.label}
          </Text>
        </Node>
        <Node position={[0, 30]} style={{ fill: 'none', stroke: 'none' }}>
          <Text font={{ size: 10.5 }} fill="#475569">
            {sample.label}
          </Text>
        </Node>
      </Scope>
    ))}
  </Layout>
);

export default AnimationGalleryDemo;
