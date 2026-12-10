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

import { allocationFigureI18n } from './allocation-figure.i18n';

/** GridLayout 物理 x→y 求解流程图的语言参数 */
export type AllocationFigureProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示列宽冻结后再按列宽重测行高并求解行轨道的单向 x→y 求解流 */
const AllocationFigure: FC<AllocationFigureProps> = props => {
  const { lang = 'zh' } = props;
  const t = allocationFigureI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="grid-axis-order" direction="right" align="center">
        <FlowEntities items={[{ id: 'measure-x', role: 'activity', text: lines(t.measureX) }]} />

        <FlowLayout
          kind="linear"
          id="columns-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['columns-input']}
        >
          <FlowEntities
            items={[
              {
                id: 'freeze-columns',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.freezeColumns),
              },
              {
                id: 'columns-input',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.columnsInput),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'remeasure-y', role: 'activity', text: lines(t.remeasureY) }]} />

        <FlowLayout
          kind="linear"
          id="rows-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['rows-input']}
        >
          <FlowEntities
            items={[
              { id: 'solve-rows', role: 'activity', text: lines(t.solveRows) },
              {
                id: 'rows-input',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.rowsInput),
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'measure-x', target: 'freeze-columns' },
          { source: 'freeze-columns', target: 'remeasure-y' },
          { source: 'remeasure-y', target: 'solve-rows' },
          {
            source: { id: 'columns-input', side: 'top' },
            target: { id: 'freeze-columns', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'rows-input', side: 'top' },
            target: { id: 'solve-rows', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default AllocationFigure;
