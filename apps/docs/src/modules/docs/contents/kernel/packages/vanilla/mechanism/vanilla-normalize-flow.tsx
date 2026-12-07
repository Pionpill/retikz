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

import { vanillaNormalizeFlowI18n } from './vanilla-normalize-flow.i18n';

export type VanillaNormalizeFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 normalizeScene 单遍遍历、内置图元与 Tier 2 embed 分派及嵌入绑定如何进入编译选项 */
const VanillaNormalizeFlow: FC<VanillaNormalizeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = vanillaNormalizeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="normalize-flow" kind="linear" direction="right" gap={36} align="center">
        <FlowEntities items={[{ id: 'norm-input', role: 'activity', text: lines(t.input) }]} />

        <FlowEntities
          items={[
            { id: 'norm-dispatch', role: 'activity', text: lines(t.dispatch), kind: LogicFigureEntityKind.Important },
          ]}
        />

        <FlowLayout id="branch-col" kind="linear" direction="down" gap={22} align="start" itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'norm-builtin', role: 'activity', text: lines(t.builtinBranch) },
              {
                id: 'norm-embed',
                role: 'activity',
                text: lines(t.embedBranch),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="result-col" kind="linear" direction="down" gap={22} align="start" itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'norm-ir', role: 'activity', text: lines(t.irOutput), kind: LogicFigureEntityKind.Important },
              {
                id: 'norm-bindings',
                role: 'activity',
                text: lines(t.bindingsOutput),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'norm-bind', role: 'activity', text: lines(t.bindStep) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'norm-input', target: 'norm-dispatch' },
          {
            source: { id: 'norm-dispatch', side: 'top' },
            target: { id: 'norm-builtin', side: 'left' },
            routing: { kind: '|-' },
            label: { text: t.edgeBuiltin, position: 0.68, side: 'top' },
          },
          {
            source: { id: 'norm-dispatch', side: 'bottom' },
            target: { id: 'norm-embed', side: 'left' },
            routing: { kind: '|-' },
            label: { text: t.edgeEmbed, position: 0.68, side: 'bottom' },
          },
          { source: 'norm-builtin', target: 'norm-ir' },
          {
            source: { id: 'norm-embed', side: 'right' },
            target: { id: 'norm-ir', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: 'norm-embed',
            target: 'norm-bindings',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'norm-ir', side: 'right' },
            target: { id: 'norm-bind', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'norm-bindings', side: 'right' },
            target: { id: 'norm-bind', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default VanillaNormalizeFlow;
