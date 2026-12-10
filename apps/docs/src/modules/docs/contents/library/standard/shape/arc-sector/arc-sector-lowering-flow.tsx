import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { arcSectorLoweringFlowI18n } from './arc-sector-lowering-flow.i18n';

export type ArcSectorLoweringFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Arc / Sector 下沉为三种 Core Path 拓扑的流程 */
const ArcSectorLoweringFlow: FC<ArcSectorLoweringFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = arcSectorLoweringFlowI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="arc-sector-flow" kind="linear" direction="right" align="center" gap={96}>
        <FlowLayout id="entry-chain" kind="linear" direction="right" align="center" gap={24}>
          <FlowEntities
            items={[
              { id: 'props', role: 'activity', text: lines(t.props) },
              { id: 'select', role: 'activity', text: lines(t.select), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>
        <FlowLayout id="branches" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'open', role: 'activity', text: lines(t.open) },
              { id: 'closed', role: 'activity', text: lines(t.closed) },
              { id: 'hollow', role: 'activity', text: lines(t.hollow) },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'props', target: 'select' },
          {
            source: { id: 'select', side: 'top' },
            target: { id: 'open', side: 'left' },
            routing: { kind: '|-' },
            label: { text: t.edgeOpen, position: 0.72 },
          },
          {
            source: { id: 'select', side: 'right' },
            target: { id: 'closed', side: 'left' },
            label: { text: t.edgeClosed, position: 0.5 },
          },
          {
            source: { id: 'select', side: 'bottom' },
            target: { id: 'hollow', side: 'left' },
            routing: { kind: '|-' },
            label: { text: t.edgeHollow, position: 0.72 },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ArcSectorLoweringFlow;
