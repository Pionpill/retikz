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

import { leafPathFlowI18n } from './leaf-path-flow.i18n';

/** Path 叶子组装流程图的显示语言 */
export type LeafPathFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Path 占位入队、退帧前切只读阶段访问 runtime 求值（含字面量快路径）与原位回填的完整流程 */
const LeafPathFlow: FC<LeafPathFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = leafPathFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="leaf-path-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="path-queue-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['queue-io']}
        >
          <FlowEntities
            items={[{ id: 'queue', role: 'activity', text: lines(t.queue), kind: LogicFigureEntityKind.Important }]}
          />
          <FlowEntities
            items={[
              { id: 'queue-io', role: 'activity', text: lines(t.queueIo), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="path-eval-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['eval-rt']}
        >
          <FlowGroup
            id="eval-group"
            caption={{
              side: 'top',
              title: { text: t.evalGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="eval-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'phase', role: 'activity', text: lines(t.phase) },
                  { id: 'compile', role: 'activity', text: lines(t.compile), kind: LogicFigureEntityKind.Important },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[{ id: 'eval-rt', role: 'activity', text: lines(t.evalRt), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'backfill', role: 'activity', text: lines(t.backfill), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'queue', target: 'eval-group' },
          { source: 'phase', target: 'compile' },
          { source: 'eval-group', target: 'backfill' },
          {
            source: 'queue-io',
            target: 'queue',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'eval-rt',
            target: 'eval-group',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default LeafPathFlow;
