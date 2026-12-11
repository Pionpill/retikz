import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { legendPipelineI18n } from './legend-pipeline.i18n';

export type LegendPipelineProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Legend 测量、排布与并列输出的流程 */
const LegendPipeline: FC<LegendPipelineProps> = props => {
  const { lang = 'zh' } = props;
  const labels = legendPipelineI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="pipeline" kind="linear" direction="right" align="center" gap={32}>
        <FlowLayout id="main-stages" kind="linear" direction="right" align="center" gap={24}>
          <FlowEntities
            items={[
              { id: 'ir', role: 'activity', text: lines(labels[0]) },
              { id: 'definition', role: 'activity', text: lines(labels[1]) },
              { id: 'resolve', role: 'activity', text: lines(labels[2]) },
              { id: 'replay', role: 'activity', text: lines(labels[3]), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>
        <FlowLayout id="outputs" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'core-ir', role: 'activity', text: lines(labels[4]) },
              { id: 'artifact', role: 'activity', text: lines(labels[5]), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'definition' },
          { source: 'definition', target: 'resolve' },
          { source: 'resolve', target: 'replay' },
          {
            source: { id: 'replay', side: 'right', overlap: 'separate' },
            target: { id: 'core-ir', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'replay', side: 'right', overlap: 'separate' },
            target: { id: 'artifact', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default LegendPipeline;
