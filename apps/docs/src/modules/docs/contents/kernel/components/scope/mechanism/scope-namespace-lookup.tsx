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

import { scopeNamespaceLookupI18n } from './scope-namespace-lookup.i18n';

/** 名称查找与注册流程的语言 */
export type ScopeNamespaceLookupProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 区分由内向外首次命中即止的查找链路与仅写当前 frame 的注册链路 */
const ScopeNamespaceLookup: FC<ScopeNamespaceLookupProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeNamespaceLookupI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="namespace-operations" kind="linear" direction="right" align="start">
        <FlowGroup id="lookup" caption={{ title: { text: t.stages[0] }, side: 'top' }}>
          <FlowLayout
            id="lookup-paths"
            kind="grid"
            placements={[
              ['current', 'outer', 'absent'],
              ['hit', null, null],
            ]}
            itemWidth="match-largest"
          >
            <FlowEntities
              items={[
                { id: 'current', role: 'activity', text: lines(t.nodes.current) },
                { id: 'outer', role: 'activity', text: lines(t.nodes.outer) },
                {
                  id: 'absent',
                  role: 'activity',
                  kind: LogicFigureEntityKind.Secondary,
                  text: lines(t.nodes.absent),
                },
                {
                  id: 'hit',
                  role: 'activity',
                  kind: LogicFigureEntityKind.Important,
                  text: lines(t.nodes.hit),
                },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowGroup id="registration" caption={{ title: { text: t.stages[1] }, side: 'top' }}>
          <FlowLayout id="registration-actions" kind="linear" direction="down" gap={22} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'register', role: 'activity', text: lines(t.nodes.register) },
                {
                  id: 'replace',
                  role: 'activity',
                  kind: LogicFigureEntityKind.Secondary,
                  text: lines(t.nodes.replace),
                },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'current', target: 'hit', label: t.edges.hit },
          { source: 'current', target: 'outer', label: t.edges.miss },
          {
            source: 'outer',
            target: 'hit',
            routing: { kind: '|-' },
            label: { text: t.edges.hit, position: 0.72 },
          },
          {
            source: 'outer',
            target: 'absent',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: t.edges.allMiss,
          },
          {
            source: 'register',
            target: 'replace',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: t.edges.exists,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeNamespaceLookup;
