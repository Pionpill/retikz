import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { nodeTopologyBlockI18n } from './node-topology-block.i18n';

/** Node 拓扑依赖关系 Block 图的语言 */
export type NodeTopologyBlockProps = { lang?: Lang };

/** 展示 Node 上游元素/上下文依赖、WeaveNodeState 拓扑属性与分类下游消费者 */
const NodeTopologyBlock: FC<NodeTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="center">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="nt-up-ctx"
                size={{ x: { kind: 'fixed', value: 260 } }}
                color="#2563eb"
                name={t.upCtxName}
                description={t.upCtxDesc}
                sectionFieldDirections={{ body: 'column' }}
                body={[
                  { label: t.upCtxScopeLabel, value: t.upCtxScopeVal },
                  { label: t.upCtxEnvLabel, value: t.upCtxEnvVal },
                ]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="nt-up-elem"
                size={{ x: { kind: 'fixed', value: 260 } }}
                color="#2563eb"
                name={t.upElemName}
                description={t.upElemDesc}
                sectionFieldDirections={{ body: 'column' }}
                body={[
                  { label: t.upElemNodeLabel, value: t.upElemNodeVal },
                  { label: t.upElemCoordLabel, value: t.upElemCoordVal },
                  { label: t.upElemScopeLabel, value: t.upElemScopeVal },
                  { label: t.upElemCompLabel, value: t.upElemCompVal },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="nt-self"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'nt-self-ctx', label: 'resolve / compile.context', value: t.selfCtxVal },
              { id: 'nt-self-deps', label: 'dependencies', value: t.selfDepsVal },
              { id: 'nt-self-reads', label: 'referenceReads', value: t.selfReadsVal },
              { id: 'nt-self-cons', label: 'consumers', value: t.selfConsVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={14} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="nt-down-path"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downPathName}
                description={t.downPathDesc}
                body={[t.downPathBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="nt-down-rel"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downRelName}
                description={t.downRelDesc}
                body={[t.downRelBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="nt-down-scope"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downScopeName}
                description={t.downScopeDesc}
                body={[t.downScopeBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="nt-down-comp"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downCompName}
                description={t.downCompDesc}
                body={[t.downCompBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'nt-up-elem', anchor: 'right' }, '-|-', { id: 'nt-self-deps', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nt-up-elem', anchor: 'right' }, '-|-', { id: 'nt-self-reads', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'nt-up-ctx', anchor: 'right' }, '-|-', { id: 'nt-self-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />

      <Draw
        way={[{ id: 'nt-self-cons', anchor: 'out' }, '-|-', { id: 'nt-down-path', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nt-self-cons', anchor: 'out' }, '-|-', { id: 'nt-down-rel', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nt-self-cons', anchor: 'out' }, '-|-', { id: 'nt-down-scope', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nt-self-cons', anchor: 'out' }, '-|-', { id: 'nt-down-comp', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default NodeTopologyBlock;
