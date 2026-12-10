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

import { circleEllipseLoweringFlowI18n } from './circle-ellipse-lowering-flow.i18n';

export type CircleEllipseLoweringFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Circle / Ellipse 两条输入分支收敛到 Core Path + Step 的流程 */
const CircleEllipseLoweringFlow: FC<CircleEllipseLoweringFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = circleEllipseLoweringFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="circle-ellipse-flow" kind="linear" direction="right" align="center" gap={32}>
        <FlowLayout id="input-tracks" kind="linear" direction="right" align="center" gap={20}>
          <FlowLayout id="input-forms" kind="linear" direction="down" gap={16} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'target-input', role: 'activity', text: lines(t.targetInput) },
                { id: 'literal-input', role: 'activity', text: lines(t.literalInput) },
              ]}
            />
          </FlowLayout>
          <FlowLayout id="normalize-steps" kind="linear" direction="down" gap={16} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'pass-target', role: 'activity', text: lines(t.passTarget) },
                { id: 'compute-geometry', role: 'activity', text: lines(t.computeGeometry) },
              ]}
            />
          </FlowLayout>
        </FlowLayout>

        <FlowLayout
          id="converge-col"
          kind="linear"
          direction="down"
          align="center"
          gap={14}
          excludeFromBounds={['angles']}
        >
          <FlowEntities
            items={[
              { id: 'path-step', role: 'activity', text: lines(t.pathStep), kind: LogicFigureEntityKind.Important },
              { id: 'angles', role: 'activity', text: lines(t.angles), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'path-output', role: 'activity', text: lines(t.output) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'target-input', target: 'pass-target' },
          { source: 'literal-input', target: 'compute-geometry' },
          {
            source: { id: 'pass-target', side: 'right' },
            target: { id: 'path-step', side: 'left', overlap: 'separate' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'compute-geometry', side: 'right' },
            target: { id: 'path-step', side: 'left', overlap: 'separate' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'angles', side: 'top' },
            target: { id: 'path-step', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'path-step', target: 'path-output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CircleEllipseLoweringFlow;
