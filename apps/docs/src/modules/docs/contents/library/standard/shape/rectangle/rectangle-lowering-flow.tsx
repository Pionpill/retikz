import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { rectangleLoweringFlowI18n } from './rectangle-lowering-flow.i18n';

export type RectangleLoweringFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Rectangle 四种输入形式收敛到 rectangle Step 与闭合 Path 的流程 */
const RectangleLoweringFlow: FC<RectangleLoweringFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = rectangleLoweringFlowI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="rectangle-flow" kind="linear" direction="right" align="center" gap={32}>
        <FlowLayout id="input-branches" kind="linear" direction="down" align="end" gap={16}>
          <FlowEntities items={[{ id: 'direct-form', role: 'activity', text: lines(t.directForm) }]} />
          <FlowLayout id="computed-branch" kind="linear" direction="right" align="center" gap={20}>
            <FlowEntities
              items={[
                { id: 'computed-form', role: 'activity', text: lines(t.computedForm) },
                { id: 'corner-calculation', role: 'activity', text: lines(t.cornerCalc) },
              ]}
            />
          </FlowLayout>
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'rectangle-step', role: 'activity', text: lines(t.rectStep), kind: LogicFigureEntityKind.Important },
            { id: 'closed-path', role: 'activity', text: lines(t.closedPath) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          {
            source: { id: 'direct-form', side: 'right' },
            target: { id: 'rectangle-step', side: 'left', overlap: 'separate' },
            routing: { kind: 'orthogonal' },
          },
          { source: 'computed-form', target: 'corner-calculation' },
          {
            source: { id: 'corner-calculation', side: 'right' },
            target: { id: 'rectangle-step', side: 'left', overlap: 'separate' },
            routing: { kind: 'orthogonal' },
          },
          { source: 'rectangle-step', target: 'closed-path' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default RectangleLoweringFlow;
