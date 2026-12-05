import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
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

import { scopeFlowI18n } from './scope-flow.i18n';

/** Scope 三态数据结构转换、上下游上下文与两段编译主链图的语言 */
export type ScopeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 IRScope → CanonicalScope → CompiledScope 横向主链、上下游上下文与跨子树两段编译分组 */
const ScopeFlow: FC<ScopeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[{ id: 'ir', role: 'activity', text: lines(t.ir), kind: LogicFigureEntityKind.Important }]}
        />
        <FlowLayout
          id="resolve-column"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['resolveCtx']}
        >
          <FlowEntities
            items={[
              { id: 'resolveCtx', role: 'activity', text: lines(t.resolveCtx), kind: LogicFigureEntityKind.Secondary },
              { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            ]}
          />
        </FlowLayout>
        <FlowEntities
          items={[{ id: 'canon', role: 'activity', text: lines(t.canon), kind: LogicFigureEntityKind.Important }]}
        />
        <FlowLayout
          id="compile-column"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['compileCtx', 'prepared']}
        >
          <FlowEntities
            items={[
              { id: 'compileCtx', role: 'activity', text: lines(t.compileCtx), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
          <FlowGroup
            id="compile-group"
            caption={{
              side: 'top',
              title: { text: t.groupCaption, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="compile-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'prep', role: 'activity', text: lines(t.prep) },
                  { id: 'subtree', role: 'activity', text: lines(t.subtree), kind: LogicFigureEntityKind.Secondary },
                  { id: 'compile', role: 'activity', text: lines(t.compile) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              { id: 'prepared', role: 'activity', text: lines(t.prepared), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
        <FlowEntities
          items={[{ id: 'compiled', role: 'activity', text: lines(t.compiled), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'resolve' },
          {
            source: { id: 'resolveCtx', side: 'bottom' },
            target: { id: 'resolve', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'resolve', target: 'canon' },
          { source: 'canon', target: 'compile-group' },
          {
            source: { id: 'compileCtx', side: 'bottom' },
            target: { id: 'compile-group', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'prep', target: 'subtree' },
          { source: 'subtree', target: 'compile' },
          { source: 'compile-group', target: 'compiled' },
          {
            source: { id: 'prepared', side: 'top' },
            target: { id: 'compile-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeFlow;
