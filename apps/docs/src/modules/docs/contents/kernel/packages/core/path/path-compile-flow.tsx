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

import { pathCompileFlowI18n } from './path-compile-flow.i18n';

/** compilePath 概念流程图的语言 */
export type PathCompileFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 compilePath 的 prepared.emit 短路、目标绑定与 emitDefinedPath 宿主隔离流程 */
const PathCompileFlow: FC<PathCompileFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathCompileFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-compile-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="middle-paths"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['fast-emit']}
        >
          <FlowEntities
            items={[
              {
                id: 'fast-emit',
                role: 'activity',
                text: lines(t.fastEmit),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowLayout id="main-row" kind="linear" direction="right" gap={16} align="center">
            <FlowLayout
              id="bind-col"
              kind="linear"
              direction="down"
              gap={14}
              align="center"
              excludeFromBounds={['prep-targets']}
            >
              <FlowEntities
                items={[
                  { id: 'bind', role: 'activity', text: lines(t.bind) },
                  {
                    id: 'prep-targets',
                    role: 'activity',
                    text: lines(t.prepTargets),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
            </FlowLayout>

            <FlowEntities
              items={[{ id: 'bound', role: 'activity', text: lines(t.bound), kind: LogicFigureEntityKind.Important }]}
            />

            <FlowLayout
              id="host-col"
              kind="linear"
              direction="down"
              gap={14}
              align="center"
              excludeFromBounds={['prep-stroke']}
            >
              <FlowGroup
                id="host-group"
                caption={{
                  side: 'top',
                  title: { text: t.hostGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
                }}
                border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
                padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
                cornerRadius={6}
              >
                <FlowLayout id="host-inner" kind="linear" direction="right" gap={16} align="center">
                  <FlowLayout id="host-lanes" kind="linear" direction="down" gap={20} itemWidth="match-largest">
                    <FlowEntities
                      items={[
                        {
                          id: 'builtin-stroke',
                          role: 'activity',
                          text: lines(t.builtinStroke),
                          kind: LogicFigureEntityKind.Important,
                        },
                        { id: 'custom-kind', role: 'activity', text: lines(t.customKind) },
                      ]}
                    />
                  </FlowLayout>
                  <FlowEntities items={[{ id: 'snapshot', role: 'activity', text: lines(t.snapshot) }]} />
                </FlowLayout>
              </FlowGroup>
              <FlowEntities
                items={[
                  {
                    id: 'prep-stroke',
                    role: 'activity',
                    text: lines(t.prepStroke),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
            </FlowLayout>
          </FlowLayout>
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'fast-emit', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'bind' },
          {
            source: { id: 'prep-targets', side: 'top' },
            target: { id: 'bind', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'bind', target: 'bound' },
          { source: 'bound', target: 'host-group' },
          { source: 'builtin-stroke', target: 'snapshot', routing: { kind: '-|' } },
          { source: 'custom-kind', target: 'snapshot', routing: { kind: '-|' } },
          {
            source: { id: 'prep-stroke', side: 'top' },
            target: { id: 'host-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'fast-emit', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'host-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathCompileFlow;
