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

import { pathStrokeGeometryI18n } from './path-stroke-geometry.i18n';

/** stroke 几何降级与按需弧长流程图的语言 */
export type PathStrokeGeometryProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 lowerStrokePathGeometry 的游标降级、连接面裁剪、圆角双命令缓冲与按需弧长定位模型 */
const PathStrokeGeometry: FC<PathStrokeGeometryProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathStrokeGeometryI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-stroke-geometry" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="lower-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-geom', 'clip-guard']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-geom',
                role: 'activity',
                text: lines(t.hitGeom),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="lower-group"
            caption={{
              side: 'top',
              title: { text: t.lowerGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="lower-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'cursor',
                    role: 'activity',
                    text: lines(t.cursor),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'round', role: 'activity', text: lines(t.round) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'clip-guard',
                role: 'activity',
                text: lines(t.clipGuard),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'geom-out', role: 'activity', text: lines(t.geomOut), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout
          id="metrics-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['skip-metrics', 'orig-metrics']}
        >
          <FlowEntities
            items={[
              {
                id: 'skip-metrics',
                role: 'activity',
                text: lines(t.skipMetrics),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="metrics-group"
            caption={{
              side: 'top',
              title: { text: t.metricsGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="metrics-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'metrics',
                    role: 'activity',
                    text: lines(t.metrics),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'positions', role: 'activity', text: lines(t.positions) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'orig-metrics',
                role: 'activity',
                text: lines(t.origMetrics),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'hit-geom', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'lower-group' },
          { source: 'cursor', target: 'round' },
          {
            source: { id: 'clip-guard', side: 'top' },
            target: { id: 'lower-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-geom', side: 'right' },
            target: { id: 'geom-out', anchor: { side: 'top', fraction: 0.35 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'lower-group', target: 'geom-out' },
          {
            source: { id: 'geom-out', anchor: { side: 'top', fraction: 0.65 } },
            target: { id: 'skip-metrics', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'geom-out', target: 'metrics-group' },
          { source: 'metrics', target: 'positions' },
          {
            source: { id: 'orig-metrics', side: 'top' },
            target: { id: 'metrics-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'skip-metrics', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'metrics-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathStrokeGeometry;
