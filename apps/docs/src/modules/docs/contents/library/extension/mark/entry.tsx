import { chevronsMarkDefinition, oplusMarkDefinition, ticksMarkDefinition } from '@retikz/extension';
import { Draw, Layout } from '@retikz/react';
import type { FC } from 'react';

/** 展示按需装配后的路径标记 */
const Entry: FC = () => (
  <Layout
    viewBox={{ x: -120, y: -40, width: 240, height: 80 }}
    compile={{ marks: [oplusMarkDefinition, ticksMarkDefinition, chevronsMarkDefinition] }}
  >
    <Draw
      way={[
        [-95, 0],
        [95, 0],
      ]}
      marks={[
        { pos: 0.22, shape: 'oplus', scale: 1.5, color: '#2563eb' },
        { pos: 0.5, shape: 'ticks', scale: 1.5, color: '#0f766e', params: { count: 2 } },
        { pos: 0.78, shape: 'chevrons', scale: 1.5, color: '#ea580c', params: { count: 2 } },
      ]}
      style={{ stroke: '#64748b', strokeWidth: 1.75 }}
    />
  </Layout>
);

export default Entry;
