import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

/** 展示 grid 横纵方向可分别继承和覆盖线型 */
const Demo: FC = () => (
  <Layout>
    <Node
      position={[0, 0]}
      shape="rectangle"
      style={{
        fill: {
          kind: 'pattern',
          shape: 'grid',
          size: 16,
          color: '#334155',
          background: '#f8fafc',
          horizontalStyle: {
            color: '#2563eb',
            dashed: true,
          },
          verticalStyle: {
            color: '#dc2626',
            strokeWidth: 2,
            dotted: true,
            lineCap: 'round',
          },
        },
        stroke: '#475569',
      }}
      layout={{ minimumSize: { width: 220, height: 120 } }}
    />
  </Layout>
);

export default Demo;
