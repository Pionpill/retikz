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

import { nodeEmitFlowI18n } from './node-emit-flow.i18n';

/** emitNode 绘制与组装流程图的语言 */
export type NodeEmitFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 emitNode 的三路按需绘制、外观解耦、条件分组包装与双通道边界输出 */
const NodeEmitFlow: FC<NodeEmitFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeEmitFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="node-emit-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="emit-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-emit-all']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-emit-all',
                role: 'activity',
                text: lines(t.hitEmitAll),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowLayout id="emit-row" kind="linear" direction="right" gap={18} align="center">
            <FlowLayout
              id="lanes-col"
              kind="linear"
              direction="down"
              gap={14}
              align="center"
              excludeFromBounds={['decouple']}
            >
              <FlowGroup
                id="lanes-group"
                caption={{
                  side: 'top',
                  title: { text: t.lanesGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
                }}
                border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
                padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
                cornerRadius={6}
              >
                <FlowLayout id="lanes-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                  <FlowEntities
                    items={[
                      { id: 'e-frame', role: 'activity', text: lines(t.eFrame) },
                      {
                        id: 'e-content',
                        role: 'activity',
                        text: lines(t.eContent),
                        kind: LogicFigureEntityKind.Important,
                      },
                      { id: 'e-labels', role: 'activity', text: lines(t.eLabels) },
                    ]}
                  />
                </FlowLayout>
              </FlowGroup>
              <FlowEntities
                items={[
                  {
                    id: 'decouple',
                    role: 'activity',
                    text: lines(t.decouple),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
            </FlowLayout>

            <FlowGroup
              id="out-group"
              caption={{
                side: 'top',
                title: { text: t.outGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
              }}
              border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
              padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
              cornerRadius={6}
            >
              <FlowLayout id="out-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                <FlowEntities
                  items={[
                    {
                      id: 'grouping',
                      role: 'activity',
                      text: lines(t.grouping),
                      kind: LogicFigureEntityKind.Important,
                    },
                    { id: 'bounds', role: 'activity', text: lines(t.bounds) },
                  ]}
                />
              </FlowLayout>
            </FlowGroup>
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
            target: { id: 'hit-emit-all', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'lanes-group' },
          {
            source: { id: 'decouple', side: 'top' },
            target: { id: 'lanes-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'lanes-group', target: 'out-group' },
          { source: 'out-group', target: 'output' },
          {
            source: { id: 'hit-emit-all', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodeEmitFlow;
