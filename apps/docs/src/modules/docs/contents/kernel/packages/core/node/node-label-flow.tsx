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

import { nodeLabelFlowI18n } from './node-label-flow.i18n';

/** Node label 布局流程图的语言 */
export type NodeLabelFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示节点附属标签的两级切片复用、零旋转轴对齐采样与相对偏移输出 */
const NodeLabelFlow: FC<NodeLabelFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeLabelFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="node-label-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="measure-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-meas']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-meas',
                role: 'activity',
                text: lines(t.hitMeas),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'measure', role: 'activity', text: lines(t.measure) },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'measured', role: 'activity', text: lines(t.measured), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout
          id="place-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-place', 'aa-guard']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-place',
                role: 'activity',
                text: lines(t.hitPlace),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="place-group"
            caption={{
              side: 'top',
              title: { text: t.placeGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="place-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'border',
                    role: 'activity',
                    text: lines(t.border),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'box', role: 'activity', text: lines(t.box) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'aa-guard',
                role: 'activity',
                text: lines(t.aaGuard),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'hit-meas', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'measure' },
          {
            source: { id: 'hit-meas', side: 'right' },
            target: { id: 'measured', anchor: { side: 'top', fraction: 0.35 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'measure', target: 'measured' },
          {
            source: { id: 'measured', anchor: { side: 'top', fraction: 0.65 } },
            target: { id: 'hit-place', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'measured', target: 'place-group' },
          { source: 'border', target: 'box' },
          {
            source: { id: 'aa-guard', side: 'top' },
            target: { id: 'place-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-place', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'place-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodeLabelFlow;
