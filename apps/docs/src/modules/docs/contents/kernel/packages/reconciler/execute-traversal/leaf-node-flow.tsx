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

import { leafNodeFlowI18n } from './leaf-node-flow.i18n';

/** Node 叶子组装流程图的显示语言 */
export type LeafNodeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Node 从读取 runtime、调用 Core 解析与编译，到 assembleNode 多路回填的完整流程 */
const LeafNodeFlow: FC<LeafNodeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = leafNodeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="leaf-node-flow" kind="linear" direction="right" gap={28} align="center">
        <FlowLayout
          id="node-resolve-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['rt-read']}
        >
          <FlowEntities items={[{ id: 'resolve', role: 'activity', text: lines(t.resolve) }]} />
          <FlowEntities
            items={[{ id: 'rt-read', role: 'activity', text: lines(t.rtRead), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowLayout
          id="node-compile-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['ws-io']}
        >
          <FlowEntities
            items={[{ id: 'compile', role: 'activity', text: lines(t.compile), kind: LogicFigureEntityKind.Important }]}
          />
          <FlowEntities
            items={[{ id: 'ws-io', role: 'activity', text: lines(t.wsIo), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowGroup
          id="assemble-group"
          caption={{
            side: 'top',
            title: { text: t.assembleGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="assemble-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'write-ns', role: 'activity', text: lines(t.writeNs), kind: LogicFigureEntityKind.Important },
                { id: 'write-draw', role: 'activity', text: lines(t.writeDraw) },
                { id: 'write-layout', role: 'activity', text: lines(t.writeLayout) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'resolve', target: 'compile' },
          { source: 'compile', target: 'assemble-group' },
          {
            source: 'rt-read',
            target: 'resolve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'ws-io',
            target: 'compile',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default LeafNodeFlow;
