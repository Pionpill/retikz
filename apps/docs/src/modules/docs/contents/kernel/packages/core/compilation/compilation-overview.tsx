import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import { BuiltinRelationRole } from '@retikz/graph';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import {
  LogicFigureEntityKind,
  LogicFigureRelationKind,
  logicFigureGraphProps,
} from '@/modules/docs/components/logic-figure';

import { compilationOverviewI18n } from './compilation-overview.i18n';

/** Core 原子阶段模型图的语言 */
export type CompilationOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Core 单实体的 resolve → canon → compile(prepared?) → compiled 契约及调用方边界 */
const CompilationOverview: FC<CompilationOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = compilationOverviewI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="compilation-overview"
        kind="grid"
        gap={{ row: 24, column: 20 }}
        placements={[
          ['ir', 'resolve', 'canon', 'compile', 'compiled'],
          [null, null, 'caller', null, null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'ir', role: 'activity', text: lines(t.ir) },
            { id: 'resolve', role: 'activity', text: lines(t.resolve), kind: LogicFigureEntityKind.Important },
            { id: 'canon', role: 'activity', text: lines(t.canon) },
            { id: 'compile', role: 'activity', text: lines(t.compile), kind: LogicFigureEntityKind.Important },
            { id: 'compiled', role: 'activity', text: lines(t.compiled) },
            { id: 'caller', role: 'activity', text: lines(t.caller), kind: LogicFigureEntityKind.Secondary },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'resolve' },
          { source: 'resolve', target: 'canon' },
          { source: 'canon', target: 'compile' },
          { source: 'compile', target: 'compiled' },
          {
            source: 'caller',
            target: 'resolve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
          {
            source: 'caller',
            target: 'compile',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompilationOverview;
