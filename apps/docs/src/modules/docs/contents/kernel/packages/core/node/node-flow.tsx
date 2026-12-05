import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import { BuiltinRelationRole } from '@retikz/graph';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import {
  LogicFigureEntityKind,
  LogicFigureRelationKind,
  logicFigureGraphProps,
} from '@/modules/docs/components/logic-figure';

import { nodeFlowI18n } from './node-flow.i18n';

/** Node 编译阶段与 Prepared 切片图的语言 */
export type NodeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Node 从 resolveNode 到 compileNode 四个内部子阶段与 PreparedNodeCompilation 接入点 */
const NodeFlow: FC<NodeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeFlowI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="node-flow"
        kind="grid"
        gap={{ row: 24, column: 20 }}
        placements={[
          ['resolve', 'measure', 'layout', 'emit', 'compiled'],
          [null, null, 'prepared', null, null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'measure', role: 'activity', text: lines(t.measure) },
            { id: 'layout', role: 'activity', text: lines(t.layout), kind: LogicFigureEntityKind.Important },
            { id: 'emit', role: 'activity', text: lines(t.emit), kind: LogicFigureEntityKind.Important },
            { id: 'compiled', role: 'activity', text: lines(t.compiled) },
            { id: 'prepared', role: 'activity', text: lines(t.prepared), kind: LogicFigureEntityKind.Secondary },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'resolve', target: 'measure' },
          { source: 'measure', target: 'layout' },
          { source: 'layout', target: 'emit' },
          { source: 'emit', target: 'compiled' },
          {
            source: 'prepared',
            target: 'layout',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'prepared',
            target: 'emit',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodeFlow;
