import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { pathTopologyBlockI18n } from './path-topology-block.i18n';

/** Path 拓扑依赖关系 Block 图的语言 */
export type PathTopologyBlockProps = { lang?: Lang };

/** 用三列 LogicBlock 展示 Path 的上游目标/环境、自身延迟通道与下游容器 */
const PathTopologyBlock: FC<PathTopologyBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathTopologyBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={28} alignItems="center">
        <FlexLayoutItem>
          <LogicBlock
            id="pt-up"
            size={{ x: { kind: 'fixed', value: 260 } }}
            color="#2563eb"
            name={t.upName}
            description={t.upDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { label: t.upTargetsLabel, value: t.upTargetsVal },
              { label: t.upScopeLabel, value: t.upScopeVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="pt-self"
            size={{ x: { kind: 'fixed', value: 236 } }}
            name={t.selfName}
            description={t.selfDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { id: 'pt-self-read', label: t.selfReadLabel, value: t.selfReadVal },
              { id: 'pt-self-pub', label: t.selfPubLabel, value: t.selfPubVal },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="pt-down"
            size={{ x: { kind: 'fixed', value: 260 } }}
            color="#15803d"
            name={t.downName}
            description={t.downDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { label: t.downScopeLabel, value: t.downScopeVal },
              { label: t.downSceneLabel, value: t.downSceneVal },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'pt-up', anchor: 'right' }, '-|-', { id: 'pt-self-read', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pt-self-pub', anchor: 'out' }, '-|-', { id: 'pt-down', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default PathTopologyBlock;
