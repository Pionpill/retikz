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

import { coordinateLookupI18n } from './coordinate-lookup.i18n';

/** lookupReference 引用查询流程图的语言 */
export type CoordinateLookupProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 lookupReference 按读取粒度校验就绪态以及未命中时的可恢复失败路径 */
const CoordinateLookup: FC<CoordinateLookupProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateLookupI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      layout={{ direction: 'down' }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout
        id="coordinate-lookup"
        kind="grid"
        gap={{ row: 20, column: 36 }}
        placements={[
          [null, 'posPath', 'view'],
          ['query', 'boundPath', null],
          [null, 'missPath', 'fail'],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'query', role: 'activity', text: lines(t.query), kind: LogicFigureEntityKind.Important },
            { id: 'posPath', role: 'activity', text: lines(t.posPath) },
            { id: 'boundPath', role: 'activity', text: lines(t.boundPath) },
            { id: 'missPath', role: 'state', text: lines(t.missPath), kind: LogicFigureEntityKind.Secondary },
            { id: 'view', role: 'resource', text: lines(t.view), kind: LogicFigureEntityKind.ImportantData },
            { id: 'fail', role: 'state', text: lines(t.fail), kind: LogicFigureEntityKind.Secondary },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'query', target: 'posPath', routing: { kind: '|-' } },
          { source: 'query', target: 'boundPath' },
          {
            source: 'query',
            target: 'missPath',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.missEdge, position: 0.72 },
          },
          { source: 'posPath', target: 'view' },
          {
            source: 'boundPath',
            target: 'view',
            routing: { kind: '-|' },
            label: { text: t.resolvedEdge, position: 0.28 },
          },
          {
            source: 'boundPath',
            target: 'missPath',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.placeholderEdge, position: 0.5, side: 'center', gap: 3 },
          },
          {
            source: 'missPath',
            target: 'fail',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CoordinateLookup;
