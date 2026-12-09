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

import { compositeContextFlowI18n } from './composite-context-flow.i18n';

/** Composite 子树上下文传播与读取核验流程图的语言 */
export type CompositeContextFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Composite 子树上下文的建键、择支提供、链式传播、最近读取与缓存核验闭环 */
const CompositeContextFlow: FC<CompositeContextFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeContextFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-context-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'key', role: 'activity', text: lines(t.key) }]} />

        <FlowLayout
          id="provide-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['lineage']}
        >
          <FlowEntities
            items={[
              {
                id: 'provide',
                role: 'activity',
                text: lines(t.provide),
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'lineage',
                role: 'activity',
                text: lines(t.lineage),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowGroup
          id="branch-group"
          caption={{
            side: 'top',
            title: { text: t.branchGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="branch-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'enter', role: 'activity', text: lines(t.enter), kind: LogicFigureEntityKind.Important },
                { id: 'passthrough', role: 'activity', text: lines(t.passthrough) },
                { id: 'isolated', role: 'activity', text: lines(t.isolated), kind: LogicFigureEntityKind.Secondary },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout id="read-col" kind="linear" direction="down" gap={14} align="center" excludeFromBounds={['cache']}>
          <FlowEntities
            items={[
              { id: 'read', role: 'activity', text: lines(t.read), kind: LogicFigureEntityKind.Important },
              { id: 'cache', role: 'activity', text: lines(t.cache), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'key', target: 'provide' },
          {
            source: { id: 'lineage', side: 'top' },
            target: { id: 'provide', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'provide', target: 'branch-group' },
          { source: 'branch-group', target: 'read' },
          {
            source: { id: 'read', side: 'bottom' },
            target: { id: 'cache', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeContextFlow;
