import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { compositeTopologyBlockI18n } from './composite-topology-block.i18n';

/** Composite 拓扑依赖关系 Block 图的语言 */
export type CompositeTopologyBlockProps = { lang?: Lang };

/** 展示 Composite 上游上下文/元素依赖、WeaveCompositeState 拓扑属性与分类下游消费者 */
const CompositeTopologyBlock: FC<CompositeTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="center">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="cmp-up-ctx"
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
                id="cmp-up-elem"
                size={{ x: { kind: 'fixed', value: 260 } }}
                color="#2563eb"
                name={t.upElemName}
                description={t.upElemDesc}
                sectionFieldDirections={{ body: 'column' }}
                body={[
                  { label: t.upElemLeafLabel, value: t.upElemLeafVal },
                  { label: t.upElemScopeLabel, value: t.upElemScopeVal },
                  { label: t.upElemCompLabel, value: t.upElemCompVal },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="cmp-self"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'cmp-self-ctx', label: 'origin.context / bindings', value: t.selfCtxVal },
              { id: 'cmp-self-deps', label: 'dependencies', value: t.selfDepsVal },
              { id: 'cmp-self-reads', label: 'referenceReads', value: t.selfReadsVal },
              { id: 'cmp-self-cons', label: 'consumers', value: t.selfConsVal },
              { id: 'cmp-self-contrib', label: 'contribution', value: t.selfContribVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={14} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="cmp-down-path"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downPathName}
                description={t.downPathDesc}
                body={[t.downPathBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="cmp-down-rel"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downRelName}
                description={t.downRelDesc}
                body={[t.downRelBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="cmp-down-comp"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downCompName}
                description={t.downCompDesc}
                body={[t.downCompBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="cmp-down-parent"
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
        way={[{ id: 'cmp-up-ctx', anchor: 'right' }, '-|-', { id: 'cmp-self-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cmp-up-elem', anchor: 'right' }, '-|-', { id: 'cmp-self-deps', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cmp-up-elem', anchor: 'right' }, '-|-', { id: 'cmp-self-reads', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />

      <Draw
        way={[{ id: 'cmp-self-cons', anchor: 'out' }, '-|-', { id: 'cmp-down-path', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cmp-self-cons', anchor: 'out' }, '-|-', { id: 'cmp-down-rel', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cmp-self-cons', anchor: 'out' }, '-|-', { id: 'cmp-down-comp', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cmp-self-contrib', anchor: 'out' }, '-|-', { id: 'cmp-down-parent', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default CompositeTopologyBlock;
