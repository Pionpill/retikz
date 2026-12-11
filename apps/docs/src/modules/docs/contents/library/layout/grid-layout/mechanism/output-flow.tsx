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

import { outputFlowI18n } from './output-flow.i18n';

/** GridLayout 最终输出流程图的语言参数 */
export type OutputFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示冻结轨道后仅回放选中候选、隔离试测并发布 Scene 与 Artifact 的流程 */
const OutputFlow: FC<OutputFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = outputFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="grid-output-flow" direction="right" align="center">
        <FlowEntities items={[{ id: 'frozen-tracks', role: 'activity', text: lines(t.frozenTracks) }]} />

        <FlowLayout
          kind="linear"
          id="final-probe-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['discarded-probes']}
        >
          <FlowEntities
            items={[
              { id: 'final-probe', role: 'activity', text: lines(t.finalProbe) },
              {
                id: 'discarded-probes',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.discardedProbes),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          kind="linear"
          id="replay-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['placement-rules']}
        >
          <FlowEntities
            items={[
              {
                id: 'align-replay',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.alignReplay),
              },
              {
                id: 'placement-rules',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.placementRules),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'publish', role: 'activity', text: lines(t.publish) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'frozen-tracks', target: 'final-probe' },
          { source: 'final-probe', target: 'align-replay' },
          { source: 'align-replay', target: 'publish' },
          {
            source: { id: 'final-probe', side: 'bottom' },
            target: { id: 'discarded-probes', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'placement-rules', side: 'top' },
            target: { id: 'align-replay', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default OutputFlow;
