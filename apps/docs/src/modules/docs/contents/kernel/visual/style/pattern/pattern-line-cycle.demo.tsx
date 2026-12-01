import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

/** 展示每 N 条主线与任意线型序列两种周期表达 */
const Demo: FC = () => (
  <Layout>
    <Node
      position={[-95, 0]}
      shape="rectangle"
      style={{
        fill: {
          kind: 'pattern',
          shape: 'lines',
          size: 8,
          color: '#2563eb',
          background: '#eff6ff',
          lineStyleCycle: {
            period: 5,
            overrides: [{ index: 0, style: { strokeWidth: 3 } }],
          },
        },
        stroke: '#2563eb',
      }}
      layout={{ minimumSize: { width: 150, height: 120 } }}
    />
    <Node
      position={[95, 0]}
      shape="rectangle"
      style={{
        fill: {
          kind: 'pattern',
          shape: 'lines',
          size: 8,
          color: '#7c3aed',
          background: '#faf5ff',
          lineStyleCycle: {
            period: 3,
            overrides: [
              { index: 1, style: { dotted: true, lineCap: 'round' } },
              { index: 2, style: { dashed: true, color: '#c026d3' } },
            ],
          },
        },
        stroke: '#7c3aed',
      }}
      layout={{ minimumSize: { width: 150, height: 120 } }}
    />
  </Layout>
);

export default Demo;
