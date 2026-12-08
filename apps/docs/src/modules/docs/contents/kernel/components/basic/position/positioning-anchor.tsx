import { Draw, Layout, Node } from '@retikz/react';
import type { FC } from 'react';

const Demo: FC = () => (
  <Layout>
    <Node id="source" position={[0, 0]}>
      source
    </Node>
    <Node
      id="aligned"
      position={{
        kind: 'anchor',
        target: { id: 'source', anchor: 'bottom-left', offset: [24, 16] },
        selfAnchor: 'top-left',
      }}
    >
      aligned
    </Node>
    <Draw
      way={[
        { id: 'source', anchor: 'bottom-left' },
        { id: 'aligned', anchor: 'top-left' },
      ]}
      arrow="->"
    />
  </Layout>
);

export default Demo;
