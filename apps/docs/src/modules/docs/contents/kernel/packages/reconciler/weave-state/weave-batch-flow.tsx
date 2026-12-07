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

import { weaveBatchFlowI18n } from './weave-batch-flow.i18n';

/** Weave 批次编辑事务流程图的语言 */
export type WeaveBatchFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 WeaveBatch 经写时浅拷贝、索引刷新、阶段复用调度到三段提交/回滚的事务主链 */
const WeaveBatchFlow: FC<WeaveBatchFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveBatchFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="weave-batch-flow" kind="linear" direction="right" gap={24} align="center">
        <FlowEntities items={[{ id: 'batch', role: 'activity', text: lines(t.batch) }]} />

        <FlowGroup
          id="stage-group"
          caption={{
            side: 'top',
            title: { text: t.stageGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="stage-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'edit', role: 'activity', text: lines(t.edit), kind: LogicFigureEntityKind.Important },
                { id: 'index', role: 'activity', text: lines(t.index) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout
          id="schedule-col"
          kind="linear"
          direction="down"
          gap={36}
          align="center"
          excludeFromBounds={['rollback']}
        >
          <FlowEntities
            items={[
              { id: 'schedule', role: 'activity', text: lines(t.schedule), kind: LogicFigureEntityKind.Important },
              { id: 'rollback', role: 'activity', text: lines(t.rollback), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowGroup
          id="commit-group"
          caption={{
            side: 'top',
            title: { text: t.commitGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="commit-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'commit', role: 'activity', text: lines(t.commit) },
                { id: 'finish', role: 'activity', text: lines(t.finish) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'batch', target: 'stage-group' },
          { source: 'edit', target: 'index' },
          { source: 'stage-group', target: 'schedule' },
          { source: 'schedule', target: 'commit-group' },
          { source: 'commit', target: 'finish' },
          {
            source: { id: 'stage-group', side: 'bottom' },
            target: { id: 'rollback', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: { id: 'schedule', side: 'bottom' },
            target: { id: 'rollback', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'commit-group', side: 'bottom' },
            target: { id: 'rollback', side: 'right' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default WeaveBatchFlow;
