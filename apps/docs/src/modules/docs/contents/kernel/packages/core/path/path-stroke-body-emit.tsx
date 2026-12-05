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

import { pathStrokeBodyEmitI18n } from './path-stroke-body-emit.i18n';

/** stroke 端点箭头与线身收缩流程图的语言 */
export type PathStrokeBodyEmitProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示端点箭头保护区、lowerStrokeBody 保形切分、延迟 appearanceOf 与三路绘制包装 */
const PathStrokeBodyEmit: FC<PathStrokeBodyEmitProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathStrokeBodyEmitI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-stroke-body-emit" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="body-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-body-l', 'protected']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-body-l',
                role: 'activity',
                text: lines(t.hitBodyL),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="body-group"
            caption={{
              side: 'top',
              title: { text: t.bodyGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="body-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'contact', role: 'activity', text: lines(t.contact) },
                  {
                    id: 'split',
                    role: 'activity',
                    text: lines(t.split),
                    kind: LogicFigureEntityKind.Important,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'protected',
                role: 'activity',
                text: lines(t.protectedRange),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'body-out', role: 'activity', text: lines(t.bodyOut), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout
          id="emit-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-body-e', 'lazy-paint']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-body-e',
                role: 'activity',
                text: lines(t.hitBodyE),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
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
            <FlowLayout id="emit-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'arrows-body',
                    role: 'activity',
                    text: lines(t.arrowsBody),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'marks-labels', role: 'activity', text: lines(t.marksLabels) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'lazy-paint',
                role: 'activity',
                text: lines(t.lazyPaint),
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
            target: { id: 'hit-body-l', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'body-group' },
          { source: 'contact', target: 'split' },
          {
            source: { id: 'protected', side: 'top' },
            target: { id: 'body-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-body-l', side: 'right' },
            target: { id: 'body-out', anchor: { side: 'top', fraction: 0.35 } },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'body-group', target: 'body-out' },
          {
            source: { id: 'body-out', anchor: { side: 'top', fraction: 0.65 } },
            target: { id: 'hit-body-e', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'body-out', target: 'emit-group' },
          {
            source: { id: 'lazy-paint', side: 'top' },
            target: { id: 'emit-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-body-e', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'emit-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathStrokeBodyEmit;
