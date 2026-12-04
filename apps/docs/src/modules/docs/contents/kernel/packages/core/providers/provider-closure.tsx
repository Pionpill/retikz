import { Draw, Layout } from '@retikz/react';
import { Array, Map } from '@retikz/standard-react/collection';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { providerClosureI18n } from './provider-closure.i18n';

/** Provider 索引与拓扑物化快照的语言 */
export type ProviderClosureProps = { lang?: Lang };

/** 用 Map 与 Array 展示 linkPair 传递依赖、Ribbon 参数聚合与未达项跳过 */
const ProviderClosure: FC<ProviderClosureProps> = props => {
  const { lang = 'zh' } = props;
  const t = providerClosureI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <Map
        position={[0, 0]}
        label={{ text: t.indexTitle }}
        entries={[
          {
            key: { content: 'composite:example/linkPair' },
            value: { id: 'p-link', content: 'deps: [badge, arrow:diamond]', style: { fill: 'dodgerblue' } },
          },
          {
            key: { content: 'composite:example/badge' },
            value: { id: 'p-badge', content: 'deps: [], params: []', style: { fill: 'darkorange' } },
          },
          {
            key: { content: 'arrow:diamond' },
            value: { id: 'p-arrow', content: 'deps: [], params: []', style: { fill: 'darkorange' } },
          },
          {
            key: { content: 'path:ribbon' },
            value: { id: 'p-ribbon', content: 'deps: [], params: [p1, p2]', style: { fill: 'dodgerblue' } },
          },
          {
            key: { content: 'clip:unused' },
            value: { id: 'p-unused', content: t.unusedValue },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 184 } },
          value: { layout: { width: 224 } },
        }}
      />
      <Array
        position={[0, 186]}
        label={{ text: t.orderTitle }}
        defaultCell={{ layout: { width: 126, height: 28 }, style: { font: { size: 11.5 } } }}
        items={[
          { id: 'ord-1', content: '1. example/badge', style: { fill: 'darkorange' } },
          { id: 'ord-2', content: '2. arrow:diamond', style: { fill: 'darkorange' } },
          { id: 'ord-3', content: '3. example/linkPair', style: { fill: 'dodgerblue' } },
          { id: 'ord-4', content: '4. ribbon(p1, p2)', style: { fill: 'dodgerblue' } },
        ]}
      />
      <Draw
        way={['p-link.right', [436, 14], [436, 74], 'p-arrow.right']}
        label={{ text: t.depLabel, side: 'right', font: { size: 11 } }}
        arrow="->"
        style={{ dashPattern: [5, 3] }}
      />
      <Draw way={[[436, 44], 'p-badge.right']} arrow="->" style={{ dashPattern: [5, 3] }} />
    </Layout>
  );
};

export default ProviderClosure;
