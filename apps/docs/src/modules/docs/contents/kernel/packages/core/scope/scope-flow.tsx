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

import { scopeFlowI18n } from './scope-flow.i18n';

/** Scope 两段放置与编译主链图的语言 */
export type ScopeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Scope 跨越子树执行前后的 Core 阶段与 Reconciler 交接点 */
const ScopeFlow: FC<ScopeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      layout={{ direction: 'down' }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout
        id="scope-flow"
        kind="grid"
        gap={{ row: 28, column: 24 }}
        placements={[
          ['resolve', 'prep', 'subtree'],
          ['prepared', 'compile', 'compiled'],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'prep', role: 'activity', text: lines(t.prep), kind: LogicFigureEntityKind.Important },
            { id: 'subtree', role: 'activity', text: lines(t.subtree), kind: LogicFigureEntityKind.Secondary },
            { id: 'prepared', role: 'activity', text: lines(t.prepared), kind: LogicFigureEntityKind.Secondary },
            { id: 'compile', role: 'activity', text: lines(t.compile), kind: LogicFigureEntityKind.Important },
            { id: 'compiled', role: 'activity', text: lines(t.compiled) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'resolve', target: 'prep' },
          { source: 'prep', target: 'subtree' },
          { source: 'subtree', target: 'compile', routing: { kind: 'orthogonal' } },
          { source: 'compile', target: 'compiled' },
          {
            source: 'prepared',
            target: 'compile',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeFlow;
