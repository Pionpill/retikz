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

import { replayCommitFlowI18n } from './replay-commit-flow.i18n';

/** 原子预检与重放提交流程图的显示语言 */
export type ReplayCommitFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 preflightCompositeOutputs 校验、环境漂移重物化与 commitCompositeReplay 合并进父帧的流程 */
const ReplayCommitFlow: FC<ReplayCommitFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = replayCommitFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="replay-commit-flow" kind="linear" direction="right" gap={28} align="center">
        <FlowEntities
          items={[
            { id: 'preflight', role: 'activity', text: lines(t.preflight), kind: LogicFigureEntityKind.Important },
          ]}
        />

        <FlowLayout
          id="drift-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['rematerialize']}
        >
          <FlowEntities
            items={[
              { id: 'drift', role: 'activity', text: lines(t.drift) },
              {
                id: 'rematerialize',
                role: 'activity',
                text: lines(t.rematerialize),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowGroup
          id="merge-group"
          caption={{
            side: 'top',
            title: { text: t.mergeGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="merge-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'wrap', role: 'activity', text: lines(t.wrap) },
                { id: 'project', role: 'activity', text: lines(t.project), kind: LogicFigureEntityKind.Important },
                { id: 'relocate', role: 'activity', text: lines(t.relocate) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities items={[{ id: 'parent', role: 'activity', text: lines(t.parent) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'preflight', target: 'drift' },
          { source: 'drift', target: 'merge-group' },
          {
            source: { id: 'drift', side: 'bottom' },
            target: { id: 'rematerialize', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'rematerialize', side: 'right' },
            target: { id: 'merge-group', side: 'left' },
            routing: { kind: 'orthogonal' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'merge-group', target: 'parent' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ReplayCommitFlow;
