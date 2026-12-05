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

import { coordinateFlowI18n } from './coordinate-flow.i18n';

/** 坐标求值与目标绑定主链图的语言 */
export type CoordinateFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Coordinate 的解析、局部求点与 Path 目标求值复用路径 */
const CoordinateFlow: FC<CoordinateFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      layout={{ direction: 'down' }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout
        id="coordinate-flow"
        kind="grid"
        gap={{ row: 28, column: 24 }}
        placements={[
          ['ir', 'resolve', 'canon'],
          ['ctx', 'evalPos', 'compiled'],
          [null, 'target', null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'ir', role: 'activity', text: lines(t.ir) },
            { id: 'resolve', role: 'activity', text: lines(t.resolve), kind: LogicFigureEntityKind.Important },
            { id: 'canon', role: 'activity', text: lines(t.canon) },
            { id: 'ctx', role: 'activity', text: lines(t.ctx), kind: LogicFigureEntityKind.Secondary },
            { id: 'evalPos', role: 'activity', text: lines(t.evalPos), kind: LogicFigureEntityKind.Important },
            { id: 'compiled', role: 'activity', text: lines(t.compiled) },
            { id: 'target', role: 'activity', text: lines(t.target), kind: LogicFigureEntityKind.Secondary },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'resolve' },
          { source: 'resolve', target: 'canon' },
          { source: 'canon', target: 'evalPos', routing: { kind: 'orthogonal' } },
          { source: 'evalPos', target: 'compiled' },
          {
            source: 'ctx',
            target: 'evalPos',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'ctx',
            target: 'target',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: 'evalPos',
            target: 'target',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CoordinateFlow;
