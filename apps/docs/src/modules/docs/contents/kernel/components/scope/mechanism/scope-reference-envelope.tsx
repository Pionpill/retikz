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

import { scopeReferenceEnvelopeI18n } from './scope-reference-envelope.i18n';

/** 整体引用流程的语言 */
export type ScopeReferenceEnvelopeProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示子树布局汇总为包络后核对父 frame 占位身份，未覆盖时回填占位、已覆盖时保留后定义子节点 */
const ScopeReferenceEnvelope: FC<ScopeReferenceEnvelopeProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeReferenceEnvelopeI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="reference-paths" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'layouts', role: 'activity', text: lines(t.nodes.layouts) },
            { id: 'envelope', role: 'activity', text: lines(t.nodes.envelope) },
          ]}
        />

        <FlowLayout
          id="check-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['placeholder']}
        >
          <FlowEntities
            items={[
              { id: 'check', role: 'activity', text: lines(t.nodes.check) },
              {
                id: 'placeholder',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.nodes.placeholder),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="outcome-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['preserve']}
        >
          <FlowEntities
            items={[
              {
                id: 'resolved',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.nodes.resolved),
              },
              {
                id: 'preserve',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.nodes.preserve),
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'layouts', target: 'envelope' },
          { source: 'envelope', target: 'check' },
          {
            source: 'placeholder',
            target: 'check',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'check', target: 'resolved', label: t.edges.unchanged },
          {
            source: 'check',
            target: 'preserve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.edges.replaced, position: 0.72 },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeReferenceEnvelope;
