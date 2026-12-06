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

import { scopeVisitI18n } from './scope-visit.i18n';

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 一次完整 Scope 访问中的三阶段调用顺序 */
const ScopeVisit: FC<{ lang?: Lang }> = ({ lang = 'zh' }) => {
  const t = scopeVisitI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-visit" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[
            { id: 'enter', role: 'activity', text: lines(t.enter) },
            { id: 'visit', role: 'activity', text: lines(t.visit) },
          ]}
        />

        <FlowLayout
          id="reconcile-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['transforms']}
        >
          <FlowGroup
            id="reconcile-group"
            caption={{
              side: 'top',
              title: { text: t.reconcileGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="reconcile-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'layout', role: 'activity', text: lines(t.layout) },
                  { id: 'project', role: 'activity', text: lines(t.project), kind: LogicFigureEntityKind.Important },
                  { id: 'paths', role: 'activity', text: lines(t.paths), kind: LogicFigureEntityKind.Important },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[
              { id: 'transforms', role: 'activity', text: lines(t.transforms), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'exit', role: 'activity', text: lines(t.exit) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'enter', target: 'visit' },
          { source: 'visit', target: 'reconcile-group' },
          { source: 'layout', target: 'project' },
          { source: 'project', target: 'paths' },
          { source: 'reconcile-group', target: 'exit' },
          {
            source: { id: 'transforms', side: 'top' },
            target: { id: 'reconcile-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeVisit;
