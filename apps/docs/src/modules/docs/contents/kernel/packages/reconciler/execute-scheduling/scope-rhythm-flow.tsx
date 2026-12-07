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

import { scopeRhythmFlowI18n } from './scope-rhythm-flow.i18n';

/** Scope 嵌套三步节奏流程图的显示语言 */
export type ScopeRhythmFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示嵌套 Scope 中进入建帧、先定包络变换再回填路径、最后弹栈上交的三步节奏 */
const ScopeRhythmFlow: FC<ScopeRhythmFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeRhythmFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-rhythm-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[
            { id: 'enter', role: 'activity', text: lines(t.enter) },
            { id: 'children', role: 'activity', text: lines(t.children) },
          ]}
        />

        <FlowLayout
          id="settle-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['ns-frame']}
        >
          <FlowGroup
            id="settle-group"
            caption={{
              side: 'top',
              title: { text: t.settleGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="settle-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'compile-scope', role: 'activity', text: lines(t.compileScope) },
                  {
                    id: 'patch-geo',
                    role: 'activity',
                    text: lines(t.patchGeo),
                    kind: LogicFigureEntityKind.Important,
                  },
                  {
                    id: 'flush-paths',
                    role: 'activity',
                    text: lines(t.flushPaths),
                    kind: LogicFigureEntityKind.Important,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[
              {
                id: 'ns-frame',
                role: 'activity',
                text: lines(t.nsFrame),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'exit', role: 'activity', text: lines(t.exit) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'enter', target: 'children' },
          { source: 'children', target: 'settle-group' },
          { source: 'compile-scope', target: 'patch-geo' },
          { source: 'patch-geo', target: 'flush-paths' },
          { source: 'settle-group', target: 'exit' },
          {
            source: { id: 'ns-frame', side: 'top' },
            target: { id: 'settle-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeRhythmFlow;
