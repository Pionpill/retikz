import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { scopeTopologyBlockI18n } from './scope-topology-block.i18n';

/** Scope 拓扑依赖关系 Block 图的语言 */
export type ScopeTopologyBlockProps = { lang?: Lang };

/** 展示 Scope 上游元素/上下文依赖、WeaveScopeState 双向拓扑属性与分类下游消费者 */
const ScopeTopologyBlock: FC<ScopeTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="center">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="st-up-ctx"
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
                id="st-up-elem"
                size={{ x: { kind: 'fixed', value: 260 } }}
                color="#2563eb"
                name={t.upElemName}
                description={t.upElemDesc}
                sectionFieldDirections={{ body: 'column' }}
                body={[
                  { label: t.upElemLeafLabel, value: t.upElemLeafVal },
                  { label: t.upElemSubLabel, value: t.upElemSubVal },
                  { label: t.upElemRefLabel, value: t.upElemRefVal },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="st-self"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'st-self-ctx', label: 'resolve / compile.context', value: t.selfCtxVal },
              { id: 'st-self-deps', label: 'dependencies', value: t.selfDepsVal },
              { id: 'st-self-reads', label: 'referenceReads', value: t.selfReadsVal },
              { id: 'st-self-cons', label: 'consumers', value: t.selfConsVal },
              { id: 'st-self-pub', label: 'publishedChildren', value: t.selfPubVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={14} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="st-down-desc"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downDescName}
                description={t.downDescDesc}
                body={[t.downDescBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="st-down-path"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downPathName}
                description={t.downPathDesc}
                body={[t.downPathBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="st-down-rel"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downRelName}
                description={t.downRelDesc}
                body={[t.downRelBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="st-down-parent"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downParentName}
                description={t.downParentDesc}
                body={[t.downParentBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'st-up-elem', anchor: 'right' }, '-|-', { id: 'st-self-deps', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'st-up-elem', anchor: 'right' }, '-|-', { id: 'st-self-reads', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'st-up-ctx', anchor: 'right' }, '-|-', { id: 'st-self-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />

      <Draw
        way={[{ id: 'st-self-ctx', anchor: 'out' }, '-|-', { id: 'st-down-desc', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'st-self-cons', anchor: 'out' }, '-|-', { id: 'st-down-path', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'st-self-cons', anchor: 'out' }, '-|-', { id: 'st-down-rel', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'st-self-pub', anchor: 'out' }, '-|-', { id: 'st-down-parent', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default ScopeTopologyBlock;
