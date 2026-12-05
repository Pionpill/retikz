import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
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

import { scopePlacementFlowI18n } from './scope-placement-flow.i18n';

/** Scope 两段放置流程图的语言 */
export type ScopePlacementFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Scope 跨子树两段放置的四步执行顺序、锚点 pivot 延后与 placement 缓存短路 */
const ScopePlacementFlow: FC<ScopePlacementFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopePlacementFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-placement-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowLayout
          id="prep-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['pivot-note']}
        >
          <FlowEntities
            items={[
              {
                id: 'prep',
                role: 'activity',
                text: lines(t.prep),
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'pivot-note',
                role: 'activity',
                text: lines(t.pivotNote),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'subtree', role: 'activity', text: lines(t.subtree) },
            { id: 'envelope', role: 'activity', text: lines(t.envelope) },
          ]}
        />

        <FlowLayout
          id="place-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-place']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-place',
                role: 'activity',
                text: lines(t.hitPlace),
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'place',
                role: 'activity',
                text: lines(t.place),
                kind: LogicFigureEntityKind.Important,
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
            source: { id: 'pivot-note', side: 'top' },
            target: { id: 'prep', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'prep', target: 'subtree' },
          { source: 'subtree', target: 'envelope' },
          {
            source: { id: 'envelope', side: 'top' },
            target: { id: 'hit-place', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'envelope', target: 'place' },
          {
            source: { id: 'hit-place', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'place', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopePlacementFlow;
