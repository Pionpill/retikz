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

import { vanillaPipelineI18n } from './vanilla-pipeline.i18n';

export type VanillaPipelineProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 InputScene、IRScene、Scene 三类输入如何在 Vanilla 归一化、会话编译与双输出间分流 */
const VanillaPipeline: FC<VanillaPipelineProps> = props => {
  const { lang = 'zh' } = props;
  const t = vanillaPipelineI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="vanilla-pipeline" kind="linear" direction="right" gap={26} align="center">
        <FlowEntities items={[{ id: 'input-scene', role: 'activity', text: lines(t.inputScene) }]} />

        <FlowLayout
          id="normalize-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['embed-adapter']}
        >
          <FlowEntities
            items={[
              {
                id: 'embed-adapter',
                role: 'activity',
                text: lines(t.embedAdapter),
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'normalize-step',
                role: 'activity',
                text: lines(t.normalize),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="runtime-col"
          kind="linear"
          direction="down"
          gap={26}
          align="center"
          excludeFromBounds={['ir-scene']}
        >
          <FlowEntities
            items={[
              {
                id: 'runtime-step',
                role: 'activity',
                text: lines(t.runtime),
                kind: LogicFigureEntityKind.Important,
              },
              { id: 'ir-scene', role: 'activity', text: lines(t.irScene) },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="output-col"
          kind="linear"
          direction="down"
          gap={26}
          align="center"
          excludeFromBounds={['compiled-scene']}
        >
          <FlowLayout id="outputs-stack" kind="linear" direction="down" gap={12} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'dom-view', role: 'activity', text: lines(t.domView), kind: LogicFigureEntityKind.Important },
                { id: 'ssr-output', role: 'activity', text: lines(t.ssr), kind: LogicFigureEntityKind.Important },
              ]}
            />
          </FlowLayout>
          <FlowEntities items={[{ id: 'compiled-scene', role: 'activity', text: lines(t.compiledScene) }]} />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'input-scene', target: 'normalize-step' },
          {
            source: { id: 'embed-adapter', side: 'bottom' },
            target: { id: 'normalize-step', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'normalize-step', target: 'runtime-step' },
          {
            source: { id: 'ir-scene', side: 'top' },
            target: { id: 'runtime-step', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeSkipNormalize, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'runtime-step', side: 'right' },
            target: { id: 'dom-view', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'runtime-step', side: 'right' },
            target: { id: 'ssr-output', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'compiled-scene', side: 'top' },
            target: { id: 'ssr-output', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeSkipCompile, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default VanillaPipeline;
