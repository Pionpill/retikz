import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import { BuiltinRelationRole } from '@retikz/graph';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import {
  LogicFigureEntityKind,
  LogicFigureRelationKind,
  logicFigureGraphProps,
  logicFigureRelationKinds,
} from '@/modules/docs/components/logic-figure';

import { snapshotOverviewFlowI18n } from './snapshot-overview-flow.i18n';

/** 编译快照汇集与下游消费流程图的显示语言 */
export type SnapshotOverviewFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示子树输出、工作区资源与追踪器经 finalizeSceneCompilation 汇总为 SceneCompilationSnapshot 并供下游消费的链路 */
const SnapshotOverviewFlow: FC<SnapshotOverviewFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = snapshotOverviewFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="snapshot-overview-flow" kind="linear" direction="right" gap={24} align="center">
        <FlowLayout
          id="subtree-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['artifacts-in']}
        >
          <FlowEntities items={[{ id: 'subtree', role: 'activity', text: lines(t.subtree) }]} />
          <FlowEntities
            items={[
              {
                id: 'artifacts-in',
                role: 'activity',
                text: lines(t.artifactsIn),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="finalize-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['ws-in']}
        >
          <FlowEntities
            items={[
              { id: 'finalize', role: 'activity', text: lines(t.finalize), kind: LogicFigureEntityKind.Important },
            ]}
          />
          <FlowEntities
            items={[{ id: 'ws-in', role: 'activity', text: lines(t.wsIn), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'snapshot', role: 'activity', text: lines(t.snapshot), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowGroup
          id="consumer-group"
          caption={{
            side: 'top',
            title: { text: t.consumerGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="consumer-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'render', role: 'activity', text: lines(t.render) },
                { id: 'host', role: 'activity', text: lines(t.host) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'subtree', target: 'finalize' },
          { source: 'finalize', target: 'snapshot' },
          { source: 'snapshot', target: 'consumer-group' },
          {
            source: 'artifacts-in',
            target: 'subtree',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'ws-in',
            target: 'finalize',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default SnapshotOverviewFlow;
