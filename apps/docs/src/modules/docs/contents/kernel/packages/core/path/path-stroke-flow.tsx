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

import { pathStrokeFlowI18n } from './path-stroke-flow.i18n';

/** 内置 stroke 管线流程图的语言 */
export type PathStrokeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 compileStrokePath 的 layout 四步切片、emit 三路并行与 prepared 命中语义 */
const PathStrokeFlow: FC<PathStrokeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathStrokeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-stroke-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="stroke-layout-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['prep-layout']}
        >
          <FlowGroup
            id="stroke-layout-group"
            caption={{
              side: 'top',
              title: { text: t.layoutGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="stroke-layout-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 's-geo', role: 'activity', text: lines(t.geometry) },
                  { id: 's-metrics', role: 'activity', text: lines(t.metrics) },
                  { id: 's-decors', role: 'activity', text: lines(t.decors) },
                  { id: 's-body', role: 'activity', text: lines(t.body) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'prep-layout',
                role: 'activity',
                text: lines(t.prepLayout),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'layout-overall',
              role: 'activity',
              text: lines(t.layoutOverall),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout
          id="stroke-emit-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['prep-emit']}
        >
          <FlowGroup
            id="stroke-emit-group"
            caption={{
              side: 'top',
              title: { text: t.emitGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="stroke-emit-inner" kind="linear" direction="right" gap={18} align="center">
              <FlowLayout id="stroke-emit-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                <FlowEntities
                  items={[
                    { id: 'e-body', role: 'activity', text: lines(t.emitBody) },
                    { id: 'e-labels', role: 'activity', text: lines(t.emitLabels) },
                    { id: 'e-marks', role: 'activity', text: lines(t.emitMarks) },
                  ]}
                />
              </FlowLayout>
              <FlowEntities items={[{ id: 'e-wrap', role: 'activity', text: lines(t.wrap) }]} />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'prep-emit',
                role: 'activity',
                text: lines(t.prepEmit),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'emit-overall',
              role: 'activity',
              text: lines(t.emitOverall),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 's-geo', target: 's-metrics' },
          { source: 's-metrics', target: 's-decors' },
          { source: 's-decors', target: 's-body' },
          {
            source: { id: 'prep-layout', side: 'top' },
            target: { id: 'stroke-layout-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'stroke-layout-group', target: 'layout-overall' },
          { source: 'layout-overall', target: 'stroke-emit-group' },
          { source: 'e-body', target: 'e-wrap', routing: { kind: '-|' } },
          { source: 'e-labels', target: 'e-wrap' },
          { source: 'e-marks', target: 'e-wrap', routing: { kind: '-|' } },
          {
            source: { id: 'prep-emit', side: 'top' },
            target: { id: 'stroke-emit-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'stroke-emit-group', target: 'emit-overall' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathStrokeFlow;
