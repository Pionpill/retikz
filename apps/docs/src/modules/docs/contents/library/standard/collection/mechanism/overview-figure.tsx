import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { overviewFigureI18n } from './overview-figure.i18n';

export type OverviewFigureProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示集合从输入解析、自然测量到分配与回放的六步主链 */
const OverviewFigure: FC<OverviewFigureProps> = props => {
  const { lang = 'zh' } = props;
  const t = overviewFigureI18n[lang];

  return (
    <PreviewFlowDiagram
      layout={{ direction: 'down' }}
      {...logicFigureGraphProps()}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout
        id="stages"
        kind="grid"
        placements={[
          ['s0', 's1', 's2'],
          ['s3', 's4', 's5'],
        ]}
      >
        <FlowEntities
          items={t.map((pair, i) => ({
            id: `s${i}`,
            role: 'activity',
            text: lines(pair),
            ...(i === 2 || i === 3 ? { kind: LogicFigureEntityKind.Important } : {}),
          }))}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 's0', target: 's1' },
          { source: 's1', target: 's2' },
          { source: { id: 's2', side: 'bottom' }, target: { id: 's3', side: 'top' }, routing: { kind: 'orthogonal' } },
          { source: 's3', target: 's4' },
          { source: 's4', target: 's5' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default OverviewFigure;
