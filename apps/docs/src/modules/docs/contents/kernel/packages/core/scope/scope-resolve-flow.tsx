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

import { scopeResolveFlowI18n } from './scope-resolve-flow.i18n';

/** resolveScope 概念流程图的语言 */
export type ScopeResolveFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 resolveScope 四步概念主链、各步外部来源依赖与核心步骤 */
const ScopeResolveFlow: FC<ScopeResolveFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeResolveFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-resolve-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowLayout
          id="col-inherit"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-parent']}
        >
          <FlowEntities
            items={[
              { id: 'src-parent', role: 'activity', text: lines(t.srcParent), kind: LogicFigureEntityKind.Secondary },
              { id: 'inherit', role: 'activity', text: lines(t.inherit), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-envelope"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-shape-reg']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-shape-reg',
                role: 'activity',
                text: lines(t.srcShapeReg),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'envelope', role: 'activity', text: lines(t.envelope) },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-transforms"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-distance']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-distance',
                role: 'activity',
                text: lines(t.srcDistance),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'transforms', role: 'activity', text: lines(t.transforms), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-clip"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-clip-reg']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-clip-reg',
                role: 'activity',
                text: lines(t.srcClipReg),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'clip-ns', role: 'activity', text: lines(t.clipNs) },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'src-parent', side: 'bottom' },
            target: { id: 'inherit', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-shape-reg', side: 'bottom' },
            target: { id: 'envelope', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-distance', side: 'bottom' },
            target: { id: 'transforms', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-clip-reg', side: 'bottom' },
            target: { id: 'clip-ns', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'inherit', target: 'envelope' },
          { source: 'envelope', target: 'transforms' },
          { source: 'transforms', target: 'clip-ns' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeResolveFlow;
