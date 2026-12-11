import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { gridLoweringI18n } from './grid-lowering.i18n';

export type GridLoweringProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Grid IR 下沉为 Core Path / Scope 的流程 */
const GridLowering: FC<GridLoweringProps> = props => {
  const { lang = 'zh' } = props;
  const t = gridLoweringI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="grid-lowering" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'grid-ir', role: 'activity', text: lines(t.ir) },
            { id: 'normalize', role: 'activity', text: lines(t.normalize) },
            { id: 'lattice', role: 'activity', text: lines(t.lattice), kind: LogicFigureEntityKind.Important },
            { id: 'assemble', role: 'activity', text: lines(t.assemble) },
            { id: 'paths', role: 'activity', text: lines(t.output) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'grid-ir', target: 'normalize' },
          { source: 'normalize', target: 'lattice' },
          { source: 'lattice', target: 'assemble' },
          { source: 'assemble', target: 'paths' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default GridLowering;
