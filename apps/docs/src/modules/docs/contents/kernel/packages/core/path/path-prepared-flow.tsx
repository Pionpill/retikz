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

import { pathPreparedFlowI18n } from './path-prepared-flow.i18n';

/** Path Prepared 缓存命中路径流程图的语言 */
export type PathPreparedFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 compilePath 与内置 compileStrokePath 的顶层整体短路、阶段 overall 短路与全部局部切片命中路径 */
const PathPreparedFlow: FC<PathPreparedFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathPreparedFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-prepared-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="targets-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-targets']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-targets',
                role: 'activity',
                text: lines(t.hitTargets),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'bind', role: 'activity', text: lines(t.bind) },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'bound', role: 'activity', text: lines(t.bound), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout
          id="stroke-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['bottom-bypasses']}
        >
          <FlowLayout id="stroke-row" kind="linear" direction="right" gap={18} align="center">
            <FlowLayout
              id="layout-col"
              kind="linear"
              direction="down"
              gap={16}
              align="center"
              excludeFromBounds={['hit-layout-all']}
            >
              <FlowEntities
                items={[
                  {
                    id: 'hit-layout-all',
                    role: 'activity',
                    text: lines(t.hitLayoutAll),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
              <FlowGroup
                id="layout-group"
                caption={{
                  side: 'top',
                  title: { text: t.layoutGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
                }}
                border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
                padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
                cornerRadius={6}
              >
                <FlowLayout id="layout-hits" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                  <FlowEntities
                    items={[
                      {
                        id: 'hit-geom',
                        role: 'activity',
                        text: lines(t.hitGeom),
                        kind: LogicFigureEntityKind.Important,
                      },
                      { id: 'hit-metrics', role: 'activity', text: lines(t.hitMetrics) },
                      { id: 'hit-deco-l', role: 'activity', text: lines(t.hitDecoL) },
                      { id: 'hit-body-l', role: 'activity', text: lines(t.hitBodyL) },
                    ]}
                  />
                </FlowLayout>
              </FlowGroup>
            </FlowLayout>

            <FlowGroup
              id="emit-group"
              caption={{
                side: 'top',
                title: { text: t.emitGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
              }}
              border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
              padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
              cornerRadius={6}
            >
              <FlowLayout id="emit-hits" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                <FlowEntities
                  items={[
                    { id: 'hit-e-labels', role: 'activity', text: lines(t.hitELabels) },
                    { id: 'hit-e-marks', role: 'activity', text: lines(t.hitEMarks) },
                    {
                      id: 'hit-e-body',
                      role: 'activity',
                      text: lines(t.hitEBody),
                      kind: LogicFigureEntityKind.Important,
                    },
                    {
                      id: 'hit-e-wrap',
                      role: 'activity',
                      text: lines(t.hitEWrap),
                      kind: LogicFigureEntityKind.Secondary,
                    },
                  ]}
                />
              </FlowLayout>
            </FlowGroup>
          </FlowLayout>

          <FlowLayout id="bottom-bypasses" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                {
                  id: 'hit-stroke-emit',
                  role: 'activity',
                  text: lines(t.hitStrokeEmit),
                  kind: LogicFigureEntityKind.Secondary,
                },
                {
                  id: 'hit-top-emit',
                  role: 'activity',
                  text: lines(t.hitTopEmit),
                  kind: LogicFigureEntityKind.Secondary,
                },
              ]}
            />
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
            target: { id: 'hit-targets', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'bind' },
          {
            source: { id: 'hit-targets', side: 'right' },
            target: { id: 'bound', anchor: { side: 'top', fraction: 0.35 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'bind', target: 'bound' },
          {
            source: { id: 'bound', anchor: { side: 'top', fraction: 0.65 } },
            target: { id: 'hit-layout-all', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'bound', target: 'layout-group' },
          { source: 'hit-geom', target: 'hit-metrics' },
          { source: 'hit-metrics', target: 'hit-deco-l' },
          { source: 'hit-deco-l', target: 'hit-body-l' },
          {
            source: { id: 'hit-layout-all', side: 'right' },
            target: { id: 'emit-group', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'layout-group', target: 'emit-group' },
          { source: 'emit-group', target: 'output' },
          {
            source: { id: 'bound', side: 'bottom' },
            target: { id: 'hit-stroke-emit', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-stroke-emit', side: 'right' },
            target: { id: 'output', anchor: { side: 'bottom', fraction: 0.35 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'entry', side: 'bottom' },
            target: { id: 'hit-top-emit', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-top-emit', side: 'right' },
            target: { id: 'output', anchor: { side: 'bottom', fraction: 0.65 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathPreparedFlow;
