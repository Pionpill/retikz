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

import { coordinateFlowI18n } from './coordinate-flow.i18n';

/** 坐标三态数据结构转换与共享求值上下文图的语言 */
export type CoordinateFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 IRCoordinate → CanonicalCoordinate → CompiledCoordinate 横向主链与上下文复用分支 */
const CoordinateFlow: FC<CoordinateFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="coordinate-flow" kind="linear" direction="right" gap={24} align="center">
        <FlowEntities
          items={[
            { id: 'ir', role: 'activity', text: lines(t.ir), kind: LogicFigureEntityKind.Important },
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'canon', role: 'activity', text: lines(t.canon), kind: LogicFigureEntityKind.Important },
          ]}
        />
        <FlowLayout id="compile-column" kind="linear" direction="down" gap={22} align="end" excludeFromBounds={['ctx']}>
          <FlowEntities
            items={[
              { id: 'compile', role: 'activity', text: lines(t.compile) },
              { id: 'ctx', role: 'activity', text: lines(t.ctx), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
        <FlowLayout
          id="output-column"
          kind="linear"
          direction="down"
          gap={22}
          align="start"
          excludeFromBounds={['target']}
        >
          <FlowEntities
            items={[
              { id: 'compiled', role: 'activity', text: lines(t.compiled), kind: LogicFigureEntityKind.Important },
              { id: 'target', role: 'activity', text: lines(t.target), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'resolve' },
          { source: 'resolve', target: 'canon' },
          { source: 'canon', target: 'compile' },
          { source: 'compile', target: 'compiled' },
          {
            source: { id: 'ctx', side: 'top' },
            target: { id: 'compile', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'ctx',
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
