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

import { nodePreparedFlowI18n } from './node-prepared-flow.i18n';

/** Node Prepared 缓存命中路径流程图的语言 */
export type NodePreparedFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 compileNode 中 layout/emit 的整体 overall 短路与全部局部切片命中路径 */
const NodePreparedFlow: FC<NodePreparedFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodePreparedFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="node-prepared-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="layout-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-layout-all']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-layout-all',
                role: 'activity',
                text: lines(t.hitLayoutAll),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="layout-group"
            caption={{
              side: 'top',
              title: { text: t.layoutGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="layout-hits" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'hit-body',
                    role: 'activity',
                    text: lines(t.hitBody),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'hit-labels-l', role: 'activity', text: lines(t.hitLabelsL) },
                  { id: 'hit-place', role: 'activity', text: lines(t.hitPlace) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'layout-overall',
              role: 'activity',
              text: lines(t.layoutOverall),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout
          id="emit-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-emit-all']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-emit-all',
                role: 'activity',
                text: lines(t.hitEmitAll),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="emit-group"
            caption={{
              side: 'top',
              title: { text: t.emitGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="emit-hits" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'hit-e-frame', role: 'activity', text: lines(t.hitEFrame) },
                  {
                    id: 'hit-e-content',
                    role: 'activity',
                    text: lines(t.hitEContent),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'hit-e-labels', role: 'activity', text: lines(t.hitELabels) },
                  { id: 'hit-e-out', role: 'activity', text: lines(t.hitEOut), kind: LogicFigureEntityKind.Secondary },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'hit-layout-all', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'layout-group' },
          { source: 'hit-body', target: 'hit-labels-l' },
          { source: 'hit-labels-l', target: 'hit-place' },
          {
            source: { id: 'hit-layout-all', side: 'right' },
            target: { id: 'layout-overall', anchor: { side: 'top', fraction: 0.35 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'layout-group', target: 'layout-overall' },
          {
            source: { id: 'layout-overall', anchor: { side: 'top', fraction: 0.65 } },
            target: { id: 'hit-emit-all', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'layout-overall', target: 'emit-group' },
          {
            source: { id: 'hit-emit-all', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'emit-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodePreparedFlow;
