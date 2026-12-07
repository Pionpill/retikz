import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { scopeTopologyBlockI18n } from './scope-topology-block.i18n';

/** Scope 拓扑依赖关系 Block 图的语言 */
export type ScopeTopologyBlockProps = { lang?: Lang };

/** 用三列 LogicBlock 展示 Scope 的上游依赖、进入/返回双向通道与下游消费者 */
const ScopeTopologyBlock: FC<ScopeTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={28} alignItems="center">
        <FlexLayoutItem>
          <LogicBlock
            id="st-up"
            size={{ x: { kind: 'fixed', value: 260 } }}
            color="#2563eb"
            name={t.upName}
            description={t.upDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { label: t.upParentLabel, value: t.upParentVal },
              { label: t.upChildrenLabel, value: t.upChildrenVal },
              { label: t.upRefsLabel, value: t.upRefsVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="st-self"
            size={{ x: { kind: 'fixed', value: 236 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'st-self-enter', label: t.selfEnterLabel, value: t.selfEnterVal },
              { id: 'st-self-exit', label: t.selfExitLabel, value: t.selfExitVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="st-down"
            size={{ x: { kind: 'fixed', value: 260 } }}
            color="#15803d"
            name={t.downName}
            description={t.downDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { label: t.downDescLabel, value: t.downDescVal },
              { label: t.downExtLabel, value: t.downExtVal },
              { label: t.downParentLabel, value: t.downParentVal },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'st-up', anchor: 'right' }, '-|-', { id: 'st-self-enter', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'st-self-exit', anchor: 'out' }, '-|-', { id: 'st-down', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default ScopeTopologyBlock;
