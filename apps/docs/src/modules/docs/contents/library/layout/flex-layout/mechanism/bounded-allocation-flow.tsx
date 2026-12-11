import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { boundedAllocationFlowI18n } from './bounded-allocation-flow.i18n';

/** 有界分配流程图的语言参数 */
export type BoundedAllocationFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示单条 Flex 行内有界加权分配、触界冻结与收敛终止的循环过程 */
const BoundedAllocationFlow: FC<BoundedAllocationFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = boundedAllocationFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      layout={{ direction: 'down' }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout
        id="bounded-allocation"
        kind="grid"
        placements={[
          ['free', 'share', 'clamp'],
          ['finish', 'again', null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'free', role: 'activity', text: lines(t.free) },
            { id: 'share', role: 'activity', text: lines(t.share) },
            {
              id: 'clamp',
              role: 'activity',
              kind: LogicFigureEntityKind.Important,
              text: lines(t.clamp),
            },
            { id: 'again', role: 'gateway', text: lines(t.again) },
            {
              id: 'finish',
              role: 'activity',
              kind: LogicFigureEntityKind.Secondary,
              text: lines(t.finish),
            },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'free', target: 'share' },
          { source: 'share', target: 'clamp' },
          {
            source: 'clamp',
            target: 'again',
            routing: { kind: '|-' },
            label: { text: t.updateFree, position: 0.72 },
          },
          { source: 'again', target: 'share', label: t.yes },
          { source: 'again', target: 'finish', label: t.no },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default BoundedAllocationFlow;
