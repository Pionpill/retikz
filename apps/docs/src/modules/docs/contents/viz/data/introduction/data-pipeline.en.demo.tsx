import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

/**
 * Data introduction's pipeline illustration
 * @description External rows and serializable rules enter the data pipeline at runtime, producing prepared results for independent consumers
 */
const Demo: FC = () => (
  <Layout>
    <Node id="ext" position={[-275, -16]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle', lineHeight: 16 }}>
      <Text font={{ size: 15, weight: 'bold' }}>External rows</Text>
      <Text fill="gray" font={{ size: 12 }}>
        passed at runtime
      </Text>
    </Node>
    <Node id="layer" position={[-95, -16]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle', lineHeight: 16 }}>
      <Text font={{ size: 15, weight: 'bold' }}>Data pipeline</Text>
      <Text fill="gray" font={{ size: 12 }}>
        parse · validate · transform
      </Text>
    </Node>
    <Node id="channel" position={[95, -16]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle', lineHeight: 16 }}>
      <Text font={{ size: 15, weight: 'bold' }}>Prepared data</Text>
      <Text fill="gray" font={{ size: 12 }}>
        canonical rows · field model
      </Text>
    </Node>
    <Node
      id="consume"
      position={[275, -16]}
      style={{ stroke: 'none' }}
      layout={{ textAlign: 'middle', lineHeight: 16 }}
    >
      <Text font={{ size: 15, weight: 'bold' }}>Consumers</Text>
      <Text fill="gray" font={{ size: 12 }}>
        Plot · Table · app logic
      </Text>
    </Node>

    <Draw way={['ext', 'layer']} arrow="->" />
    <Draw way={['layer', 'channel']} arrow="->" />
    <Draw way={['channel', 'consume']} arrow="->" />

    <Node id="note" position={[-95, 70]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle' }}>
      <Text fill="gray" font={{ size: 12 }}>
        Serializable rules: model · format · transforms
      </Text>
    </Node>
    <Draw way={['note', 'layer']} arrow="->" style={{ stroke: 'gray', dashPattern: [4, 3] }} />
  </Layout>
);

export default Demo;
