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

/** OverlayLayout 槽位与回放流程图的语言参数 */
export type PlacementFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 OverlayLayout 从选择参照模式、求解槽位、对齐偏移到回放与容器裁切的流程 */
const PlacementFlow: FC<PlacementFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = placementFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="overlay-placement-flow" direction="right" align="center">
        <FlowEntities items={[{ id: 'choose-mode', role: 'activity', text: lines(t.chooseMode) }]} />

        <FlowLayout
          kind="linear"
          id="slot-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['placement-mode']}
        >
          <FlowEntities
            items={[
              {
                id: 'resolve-slot',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.resolveSlot),
              },
              {
                id: 'placement-mode',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.placementMode),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'align-offset', role: 'activity', text: lines(t.alignOffset) }]} />

        <FlowLayout
          kind="linear"
          id="replay-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['overflow-policy']}
        >
          <FlowEntities
            items={[
              { id: 'replay-clip', role: 'activity', text: lines(t.replayClip) },
              {
                id: 'overflow-policy',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.overflowPolicy),
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'choose-mode', target: 'resolve-slot' },
          { source: 'resolve-slot', target: 'align-offset' },
          { source: 'align-offset', target: 'replay-clip' },
          {
            source: { id: 'placement-mode', side: 'top' },
            target: { id: 'resolve-slot', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'overflow-policy', side: 'top' },
            target: { id: 'replay-clip', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PlacementFlow;
