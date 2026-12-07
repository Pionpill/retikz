import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { nodeTopologyBlockI18n } from './node-topology-block.i18n';

/** Node 拓扑依赖关系 Block 图的语言 */
export type NodeTopologyBlockProps = { lang?: Lang };

/** 用三列 LogicBlock 展示 Node 的上游生产者、自身通道与下游消费者 */
const NodeTopologyBlock: FC<NodeTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={28} alignItems="center">
        <FlexLayoutItem>
          <LogicBlock
            id="nt-up"
            size={{ x: { kind: 'fixed', value: 260 } }}
            color="#2563eb"
            name={t.upName}
            description={t.upDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'nt-up-refs', label: t.upRefsLabel, value: t.upRefsVal },
              { id: 'nt-up-scope', label: t.upScopeLabel, value: t.upScopeVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="nt-self"
            size={{ x: { kind: 'fixed', value: 236 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'nt-self-read', label: t.selfReadLabel, value: t.selfReadVal },
              { id: 'nt-self-pub', label: t.selfPubLabel, value: t.selfPubVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="nt-down"
            size={{ x: { kind: 'fixed', value: 260 } }}
            color="#15803d"
            name={t.downName}
            description={t.downDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { label: t.downPathLabel, value: t.downPathVal },
              { label: t.downRelLabel, value: t.downRelVal },
              { label: t.downScopeLabel, value: t.downScopeVal },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'nt-up', anchor: 'right' }, '-|-', { id: 'nt-self-read', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nt-self-pub', anchor: 'out' }, '-|-', { id: 'nt-down', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default NodeTopologyBlock;
