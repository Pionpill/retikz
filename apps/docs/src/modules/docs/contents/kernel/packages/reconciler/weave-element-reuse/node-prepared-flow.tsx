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

import { nodePreparedFlowI18n } from './node-prepared-flow.i18n';

/** Node prepare 缓存部分复用流程图的语言 */
export type NodePreparedFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 compileWeaveNode 按主体布局是否仍有效分流测量切片与布局/发射切片的流程 */
const NodePreparedFlow: FC<NodePreparedFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodePreparedFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="node-prepared-flow" kind="linear" direction="right" gap={26} align="center">
        <FlowEntities
          items={[
            {
              id: 'check-layout',
              role: 'activity',
              text: lines(t.checkLayout),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout id="branches" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowGroup
            id="branch-a"
            caption={{
              side: 'top',
              title: { text: t.branchA, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="branch-a-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'measure-check', role: 'activity', text: lines(t.measureCheck) },
                  {
                    id: 'measure-slice',
                    role: 'activity',
                    text: lines(t.measureSlice),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowGroup
            id="branch-b"
            caption={{
              side: 'top',
              title: { text: t.branchB, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="branch-b-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'layout-slice',
                    role: 'activity',
                    text: lines(t.layoutSlice),
                    kind: LogicFigureEntityKind.Important,
                  },
                  {
                    id: 'emit-slice',
                    role: 'activity',
                    text: lines(t.emitSlice),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities items={[{ id: 'compile-node', role: 'activity', text: lines(t.compileNode) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'check-layout', side: 'top' },
            target: { id: 'branch-a', side: 'left' },
            routing: { kind: '|-' },
          },
          {
            source: { id: 'check-layout', side: 'bottom' },
            target: { id: 'branch-b', side: 'left' },
            routing: { kind: '|-' },
          },
          { source: 'measure-check', target: 'measure-slice' },
          { source: 'layout-slice', target: 'emit-slice' },
          {
            source: { id: 'branch-a', side: 'right' },
            target: { id: 'compile-node', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
          {
            source: { id: 'branch-b', side: 'right' },
            target: { id: 'compile-node', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodePreparedFlow;
