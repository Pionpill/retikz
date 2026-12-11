import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { pipelineFigureI18n } from './pipeline-figure.i18n';

export type PipelineFigureProps = { lang?: Lang };

/** 展示 Matrix 集合从 IRMatrix 经 MeasuredCell[][] 与 CellPlacement[] 到编译输出的主链 */
const PipelineFigure: FC<PipelineFigureProps> = props => {
  const { lang = 'zh' } = props;
  const t = pipelineFigureI18n[lang];

  return (
    <PreviewFlowDiagram
      layout={{ direction: 'down' }}
      {...logicFigureGraphProps()}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="source-order" kind="linear" direction="down" containerWidth="match-largest">
        {[0, 3, 6].map(start => (
          <FlowLayout key={start} id={`row-${start}`} kind="linear" direction="right" itemWidth="fill">
            <FlowEntities
              items={t.slice(start, start + 3).map((text, offset) => {
                const index = start + offset;
                return {
                  id: `p${index}`,
                  role: 'activity',
                  text: text.split('\n').map((line, n) => ({
                    text: line,
                    font: { size: n === 0 ? 13 : 11 },
                    ...(n === 0 ? {} : { fill: 'gray' }),
                  })),
                  ...(index === 4 || index === 6 ? { kind: LogicFigureEntityKind.Important } : {}),
                };
              })}
            />
          </FlowLayout>
        ))}
      </FlowLayout>
      <FlowRelations
        items={t.slice(1).map((_, i) => ({
          source: `p${i}`,
          target: `p${i + 1}`,
          ...(i === 2 || i === 5
            ? {
                source: { id: `p${i}`, side: 'bottom' as const },
                target: { id: `p${i + 1}`, side: 'top' as const },
                routing: { kind: 'orthogonal' as const },
              }
            : {}),
        }))}
      />
    </PreviewFlowDiagram>
  );
};

export default PipelineFigure;
