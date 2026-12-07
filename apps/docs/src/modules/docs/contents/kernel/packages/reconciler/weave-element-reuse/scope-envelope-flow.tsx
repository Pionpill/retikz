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

import { scopeEnvelopeFlowI18n } from './scope-envelope-flow.i18n';

/** Scope 继承复用与增量矩形包络流程图的显示语言 */
export type ScopeEnvelopeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 resolveWeaveScope 继承复用与 updateWeaveScopeEnvelope 的 O(k) 快路径及全量回退 */
const ScopeEnvelopeFlow: FC<ScopeEnvelopeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeEnvelopeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-envelope-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'check', role: 'activity', text: lines(t.check) },
          ]}
        />

        <FlowLayout id="envelope-paths" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'fast', role: 'activity', text: lines(t.fast), kind: LogicFigureEntityKind.Important },
              { id: 'fallback', role: 'activity', text: lines(t.fallback), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'compile', role: 'activity', text: lines(t.compile) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'resolve', target: 'check' },
          { source: { id: 'check', side: 'top' }, target: { id: 'fast', side: 'left' }, routing: { kind: '|-' } },
          {
            source: { id: 'check', side: 'bottom' },
            target: { id: 'fallback', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          { source: { id: 'fast', side: 'right' }, target: { id: 'compile', side: 'top' }, routing: { kind: '-|' } },
          {
            source: { id: 'fallback', side: 'right' },
            target: { id: 'compile', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeEnvelopeFlow;
