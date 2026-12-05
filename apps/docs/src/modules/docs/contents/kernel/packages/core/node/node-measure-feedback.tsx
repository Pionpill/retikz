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

import { nodeMeasureFeedbackI18n } from './node-measure-feedback.i18n';

/** measureNodeBody 耦合求解与有界反馈流程图的语言 */
export type NodeMeasureFeedbackProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 measureNodeBody 的 prepared.frame 短路、首次前向求值、32 轮反馈与定界校验 */
const NodeMeasureFeedback: FC<NodeMeasureFeedbackProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeMeasureFeedbackI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="measure-feedback" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="middle-paths"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['fast-frame']}
        >
          <FlowEntities
            items={[
              {
                id: 'fast-frame',
                role: 'activity',
                text: lines(t.fastFrame),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowLayout id="solve-row" kind="linear" direction="right" gap={16} align="center">
            <FlowLayout
              id="forward-col"
              kind="linear"
              direction="down"
              gap={14}
              align="center"
              excludeFromBounds={['guard']}
            >
              <FlowEntities
                items={[
                  { id: 'forward', role: 'activity', text: lines(t.forward) },
                  { id: 'guard', role: 'activity', text: lines(t.guard), kind: LogicFigureEntityKind.Secondary },
                ]}
              />
            </FlowLayout>
            <FlowGroup
              id="solver-group"
              caption={{
                side: 'top',
                title: { text: t.solverGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
              }}
              border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
              padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
              cornerRadius={6}
            >
              <FlowLayout id="solver-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                <FlowEntities
                  items={[
                    {
                      id: 'no-reflow',
                      role: 'activity',
                      text: lines(t.noReflow),
                      kind: LogicFigureEntityKind.Secondary,
                    },
                    {
                      id: 'solver-overflow',
                      role: 'activity',
                      text: lines(t.solverOverflow),
                      kind: LogicFigureEntityKind.Important,
                    },
                    {
                      id: 'solver-ratio',
                      role: 'activity',
                      text: lines(t.solverRatio),
                      kind: LogicFigureEntityKind.Important,
                    },
                  ]}
                />
              </FlowLayout>
            </FlowGroup>
            <FlowEntities items={[{ id: 'clamp', role: 'activity', text: lines(t.clamp) }]} />
          </FlowLayout>
        </FlowLayout>

        <FlowEntities items={[{ id: 'output', role: 'activity', text: lines(t.output) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'fast-frame', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'forward' },
          {
            source: { id: 'guard', side: 'top' },
            target: { id: 'forward', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'forward', target: 'solver-group' },
          { source: 'solver-group', target: 'clamp' },
          {
            source: { id: 'fast-frame', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'clamp', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodeMeasureFeedback;
