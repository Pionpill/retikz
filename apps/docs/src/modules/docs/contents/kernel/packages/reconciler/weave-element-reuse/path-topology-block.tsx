import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { pathTopologyBlockI18n } from './path-topology-block.i18n';

/** Path 拓扑依赖关系 Block 图的语言 */
export type PathTopologyBlockProps = { lang?: Lang };

/** 展示 Path 上游元素/上下文依赖、WeavePathState 拓扑属性与下游容器汇总 */
const PathTopologyBlock: FC<PathTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="center">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="pt-up-ctx"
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
                id="pt-up-elem"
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
            id="pt-self"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'pt-self-ctx', label: 'resolve / compile.context', value: t.selfCtxVal },
              { id: 'pt-self-deps', label: 'dependencies', value: t.selfDepsVal },
              { id: 'pt-self-reads', label: 'referenceReads', value: t.selfReadsVal },
              { id: 'pt-self-cons', label: 'consumers', value: t.selfConsVal },
              { id: 'pt-self-contrib', label: 'contribution', value: t.selfContribVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={18} alignItems="stretch">
            <FlexLayoutItem>
              <LogicBlock
                id="pt-down-scope"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downScopeName}
                description={t.downScopeDesc}
                body={[t.downScopeBody]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <LogicBlock
                id="pt-down-scene"
                size={{ x: { kind: 'fixed', value: 240 } }}
                color="#15803d"
                name={t.downSceneName}
                description={t.downSceneDesc}
                body={[t.downSceneBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'pt-up-elem', anchor: 'right' }, '-|-', { id: 'pt-self-deps', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pt-up-elem', anchor: 'right' }, '-|-', { id: 'pt-self-reads', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'pt-up-ctx', anchor: 'right' }, '-|-', { id: 'pt-self-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />

      <Draw
        way={[{ id: 'pt-self-contrib', anchor: 'out' }, '-|-', { id: 'pt-down-scope', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pt-self-contrib', anchor: 'out' }, '-|-', { id: 'pt-down-scene', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default PathTopologyBlock;
