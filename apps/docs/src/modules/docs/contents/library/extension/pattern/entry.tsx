import { checkerboardPatternDefinition } from '@retikz/extension';
import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

/** 展示按需装配后的棋盘格填充图案 */
const Entry: FC = () => (
  <Layout viewBox={{ x: -100, y: -45, width: 200, height: 90 }} compile={{ patterns: [checkerboardPatternDefinition] }}>
    <Node
      position={[0, 0]}
      layout={{ minimumSize: { width: 120, height: 56 } }}
      style={{
        fill: { kind: 'pattern', shape: 'checkerboard', size: 10, color: '#93c5fd', background: '#eff6ff' },
        stroke: '#2563eb',
        strokeWidth: 1.5,
      }}
    />
  </Layout>
);

export default Entry;
