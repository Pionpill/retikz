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

import { placementFlowI18n } from './placement-flow.i18n';

/** GridLayout 占位流程图的语言参数 */
export type PlacementFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 GridLayout 从显式占位、自动搜索到补齐隐式轨道与生成连续槽位的流程 */
const PlacementFlow: FC<PlacementFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = placementFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="grid-placement-flow" direction="right" align="center">
        <FlowLayout
          kind="linear"
          id="explicit-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['explicit-config']}
        >
          <FlowEntities
            items={[
              { id: 'explicit', role: 'activity', text: lines(t.explicit) },
              {
                id: 'explicit-config',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.explicitConfig),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          kind="linear"
          id="auto-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['auto-config']}
        >
          <FlowEntities
            items={[
              { id: 'auto', role: 'activity', text: lines(t.auto) },
              {
                id: 'auto-config',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.autoConfig),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          kind="linear"
          id="implicit-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['implicit-config']}
        >
          <FlowEntities
            items={[
              {
                id: 'materialize',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.materialize),
              },
              {
                id: 'implicit-config',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.implicitConfig),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'slots', role: 'activity', text: lines(t.slots) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'explicit', target: 'auto' },
          { source: 'auto', target: 'materialize' },
          { source: 'materialize', target: 'slots' },
          {
            source: { id: 'explicit-config', side: 'top' },
            target: { id: 'explicit', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'auto-config', side: 'top' },
            target: { id: 'auto', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'implicit-config', side: 'top' },
            target: { id: 'materialize', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PlacementFlow;
