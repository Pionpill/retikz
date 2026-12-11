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

import { polygonLoweringFlowI18n } from './polygon-lowering-flow.i18n';

export type PolygonLoweringFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Polygon 从半径或边长输入收敛为顶点环与闭合 Path 的流程 */
const PolygonLoweringFlow: FC<PolygonLoweringFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = polygonLoweringFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="polygon-flow" kind="linear" direction="right" align="center" gap={32}>
        <FlowLayout id="size-inputs" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'radius-input', role: 'activity', text: lines(t.radiusInput) },
              { id: 'side-input', role: 'activity', text: lines(t.sideInput) },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="vertices-col"
          kind="linear"
          direction="down"
          align="center"
          gap={14}
          excludeFromBounds={['angle-input']}
        >
          <FlowEntities
            items={[
              { id: 'vertices', role: 'activity', text: lines(t.vertices), kind: LogicFigureEntityKind.Important },
              { id: 'angle-input', role: 'activity', text: lines(t.angleInput), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'path', role: 'activity', text: lines(t.path) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          {
            source: { id: 'radius-input', side: 'right' },
            target: { id: 'vertices', side: 'left', overlap: 'separate' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'side-input', side: 'right' },
            target: { id: 'vertices', side: 'left', overlap: 'separate' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'angle-input', side: 'top' },
            target: { id: 'vertices', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'vertices', target: 'path' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PolygonLoweringFlow;
