import { circleClipDefinition } from '@retikz/extension';
import { Layout, Node, Scope } from '@retikz/react';
import type { FC } from 'react';

/** 展示按需装配后的圆形裁剪 */
const Entry: FC = () => (
  <Layout viewBox={{ x: -100, y: -75, width: 200, height: 150 }} compile={{ clips: [circleClipDefinition] }}>
    <Node
      position={[0, 0]}
      shape="rectangle"
      layout={{ minimumSize: { width: 144, height: 112 } }}
      style={{ fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 1, dashPattern: [4, 3] }}
    />
    <Scope clip={{ kind: 'circle', params: { cx: 0, cy: 0, r: 46 } }}>
      <Node
        position={[0, 0]}
        shape="rectangle"
        layout={{ minimumSize: { width: 144, height: 112 } }}
        style={{
          stroke: 'none',
          fill: {
            kind: 'pattern',
            shape: 'lines',
            background: '#dbeafe',
            color: '#b3d4fc',
            size: 16,
            strokeWidth: 4.5,
            rotation: 55,
          },
        }}
      />
    </Scope>
  </Layout>
);

export default Entry;
