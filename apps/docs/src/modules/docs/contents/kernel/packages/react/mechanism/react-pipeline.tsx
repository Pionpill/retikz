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

import { reactPipelineI18n } from './react-pipeline.i18n';

export type ReactPipelineProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 JSX 与 IR 双输入如何经 React 收集与事件旁路汇入 Vanilla SceneRuntime 并挂载到 SVG / Canvas 宿主 */
const ReactPipeline: FC<ReactPipelineProps> = props => {
  const { lang = 'zh' } = props;
  const t = reactPipelineI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="react-pipeline" kind="linear" direction="right" gap={26} align="center">
        <FlowEntities items={[{ id: 'jsx-input', role: 'activity', text: lines(t.jsxChildren) }]} />

        <FlowLayout
          id="collect-col"
          kind="linear"
          direction="down"
          gap={20}
          align="center"
          excludeFromBounds={['collect-events']}
        >
          <FlowEntities
            items={[
              {
                id: 'collect-input',
                role: 'activity',
                text: lines(t.collectInput),
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'collect-events',
                role: 'activity',
                text: lines(t.collectEvents),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="runtime-col"
          kind="linear"
          direction="down"
          gap={20}
          align="center"
          excludeFromBounds={['providers', 'ir-input']}
        >
          <FlowEntities
            items={[
              {
                id: 'providers',
                role: 'activity',
                text: lines(t.providers),
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'scene-runtime',
                role: 'activity',
                text: lines(t.sceneRuntime),
                kind: LogicFigureEntityKind.Important,
              },
              { id: 'ir-input', role: 'activity', text: lines(t.irScene) },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="hosts-stack" kind="linear" direction="down" gap={12} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'svg-host', role: 'activity', text: lines(t.svgHost), kind: LogicFigureEntityKind.Important },
              { id: 'canvas-host', role: 'activity', text: lines(t.canvasHost), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'jsx-input', target: 'collect-input' },
          {
            source: { id: 'jsx-input', side: 'bottom' },
            target: { id: 'collect-events', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          { source: 'collect-input', target: 'scene-runtime' },
          {
            source: { id: 'collect-events', side: 'right' },
            target: { id: 'scene-runtime', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
            label: { text: t.edgeEventBypass, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'providers', side: 'bottom' },
            target: { id: 'scene-runtime', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'ir-input', side: 'top' },
            target: { id: 'scene-runtime', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeSkipCollect, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'scene-runtime', side: 'right' },
            target: { id: 'svg-host', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'scene-runtime', side: 'right' },
            target: { id: 'canvas-host', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ReactPipeline;
