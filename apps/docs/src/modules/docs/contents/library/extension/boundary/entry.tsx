import { cardinalBoundaryDefinition } from '@retikz/extension';
import { Draw, Layout, Node } from '@retikz/react';
import type { FC } from 'react';

/** 展示按需装配后的四向端口连接面 */
const Entry: FC = () => (
  <Layout viewBox={{ x: -130, y: -60, width: 260, height: 120 }} compile={{ boundaries: [cardinalBoundaryDefinition] }}>
    <Node
      id="hub"
      position={[0, 0]}
      boundary="cardinal"
      layout={{ minimumSize: { width: 88, height: 42 } }}
      style={{ fill: '#dbeafe', stroke: '#2563eb', strokeWidth: 1.5 }}
    >
      cardinal
    </Node>
    <Draw
      way={[[95, -36], { id: 'hub' }]}
      arrow={{ end: { shape: 'stealth', color: '#2563eb' } }}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
    <Draw
      way={[[-95, 36], { id: 'hub' }]}
      arrow={{ end: { shape: 'stealth', color: '#2563eb' } }}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
    <Draw
      way={[[20, -52], { id: 'hub' }]}
      arrow={{ end: { shape: 'stealth', color: '#2563eb' } }}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
  </Layout>
);

export default Entry;
