import { Draw, Layout } from '@retikz/react';
import { Array, Map } from '@retikz/standard-react/collection';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { compositePatchesI18n } from './composite-patches.i18n';

/** Composite 局部输出补丁数据结构图的语言 */
export type CompositePatchesProps = { lang?: Lang };

/** 用集合快照展示已提交输出基线经 replace / insert 补丁生成候选输出 */
const CompositePatches: FC<CompositePatchesProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositePatchesI18n[lang];
  const cell = { layout: { width: 118, height: 32 }, style: { font: { size: 12 } } };

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <Array
        position={[0, 0]}
        label={{ text: t.baseTitle }}
        defaultCell={cell}
        items={[
          { content: 'key:"axis" · Path' },
          { id: 'base-bar', content: 'key:"b1" · Node(10)' },
          { content: 'key:"b2" · Node(20)' },
        ]}
      />
      <Map
        position={[0, 96]}
        label={{ text: t.patchTitle }}
        entries={[
          {
            key: { content: 'patch[0]' },
            value: { id: 'p0', content: "replace target:'b1' → Node(15)", style: { fill: 'dodgerblue' } },
          },
          {
            key: { content: 'patch[1]' },
            value: { id: 'p1', content: "insert after:'b2' → key:'b3'", style: { fill: 'darkorange' } },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 72 } },
          value: { layout: { width: 220 } },
        }}
      />
      <Array
        position={[0, 210]}
        label={{ text: t.nextTitle }}
        defaultCell={cell}
        items={[
          { content: 'key:"axis" · Path' },
          { id: 'next-bar', content: 'key:"b1" · Node(15)', style: { fill: 'dodgerblue' } },
          { content: 'key:"b2" · Node(20)' },
          { id: 'next-b3', content: 'key:"b3" · Node(8)', style: { fill: 'darkorange' } },
        ]}
      />
      <Draw
        way={['p1.right', '-|', 'next-b3.top']}
        label={{ text: t.apply, side: 'right', font: { size: 11 } }}
        arrow="->"
      />
    </Layout>
  );
};

export default CompositePatches;
