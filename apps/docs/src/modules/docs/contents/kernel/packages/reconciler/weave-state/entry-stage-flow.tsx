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

import { entryStageFlowI18n } from './entry-stage-flow.i18n';

/** Weave 条目阶段状态计算与跳过流程图的语言 */
export type EntryStageFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示单条目 origin → resolve → compile → contribution 的阶段计算与相同内容跳过路径 */
const EntryStageFlow: FC<EntryStageFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = entryStageFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="entry-stage-flow" kind="linear" direction="right" gap={56} align="center">
        <FlowEntities items={[{ id: 'origin', role: 'activity', text: lines(t.origin) }]} />

        <FlowLayout
          id="resolve-col"
          kind="linear"
          direction="down"
          gap={22}
          align="center"
          excludeFromBounds={['compute-resolve']}
        >
          <FlowEntities
            items={[
              { id: 'compute-resolve', role: 'activity', text: lines(t.computeResolve) },
              {
                id: 'check-resolve',
                role: 'activity',
                text: lines(t.checkResolve),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="compile-col"
          kind="linear"
          direction="down"
          gap={22}
          align="center"
          excludeFromBounds={['compute-compile']}
        >
          <FlowEntities
            items={[
              {
                id: 'check-compile',
                role: 'activity',
                text: lines(t.checkCompile),
                kind: LogicFigureEntityKind.Important,
              },
              { id: 'compute-compile', role: 'activity', text: lines(t.computeCompile) },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'contribution', role: 'activity', text: lines(t.contribution) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'origin', target: 'check-resolve' },
          {
            source: { id: 'check-resolve', side: 'top' },
            target: { id: 'compute-resolve', side: 'bottom' },
            label: { text: t.changed, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'compute-resolve', side: 'right' },
            target: { id: 'check-compile', side: 'top' },
            routing: { kind: '-|' },
          },
          {
            source: 'check-resolve',
            target: 'check-compile',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.sameSkip, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'check-compile', side: 'bottom' },
            target: { id: 'compute-compile', side: 'top' },
            label: { text: t.changed, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'compute-compile', side: 'right' },
            target: { id: 'contribution', side: 'bottom' },
            routing: { kind: '-|' },
          },
          {
            source: 'check-compile',
            target: 'contribution',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.sameSkip, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default EntryStageFlow;
