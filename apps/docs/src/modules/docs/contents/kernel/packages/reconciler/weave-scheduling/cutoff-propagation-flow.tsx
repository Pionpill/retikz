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

import { cutoffPropagationFlowI18n } from './cutoff-propagation-flow.i18n';

/** 按读取粒度止停传播流程图的语言 */
export type CutoffPropagationFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 notifyConsumers 的三路止停与定向广播判定 */
const CutoffPropagationFlow: FC<CutoffPropagationFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = cutoffPropagationFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="cutoff-propagation-flow" kind="linear" direction="right" gap={32} align="center">
        <FlowEntities
          items={[{ id: 'producer', role: 'activity', text: lines(t.producer), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout id="cutoff-rows" kind="linear" direction="down" gap={18} align="start">
          <FlowLayout id="row-ref" kind="linear" direction="right" gap={56} align="center">
            <FlowEntities
              items={[
                { id: 'ref-check', role: 'activity', text: lines(t.refCheck), kind: LogicFigureEntityKind.Important },
                { id: 'ref-stop', role: 'activity', text: lines(t.refStop), kind: LogicFigureEntityKind.Secondary },
              ]}
            />
          </FlowLayout>

          <FlowLayout id="row-interior" kind="linear" direction="right" gap={56} align="center">
            <FlowEntities
              items={[
                { id: 'interior-check', role: 'activity', text: lines(t.interiorCheck) },
                {
                  id: 'interior-stop',
                  role: 'activity',
                  text: lines(t.interiorStop),
                  kind: LogicFigureEntityKind.Secondary,
                },
              ]}
            />
          </FlowLayout>

          <FlowLayout id="row-transform" kind="linear" direction="right" gap={56} align="center">
            <FlowEntities
              items={[
                { id: 'transform-check', role: 'activity', text: lines(t.transformCheck) },
                { id: 'transform-target', role: 'activity', text: lines(t.transformTarget) },
              ]}
            />
          </FlowLayout>
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'producer', side: 'top' },
            target: { id: 'ref-check', side: 'left' },
            routing: { kind: '|-' },
          },
          { source: 'producer', target: 'interior-check' },
          {
            source: { id: 'producer', side: 'bottom' },
            target: { id: 'transform-check', side: 'left' },
            routing: { kind: '|-' },
          },
          {
            source: 'ref-check',
            target: 'ref-stop',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.unchanged, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: 'interior-check',
            target: 'interior-stop',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.interior, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: 'transform-check',
            target: 'transform-target',
            label: { text: t.targeted, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CutoffPropagationFlow;
