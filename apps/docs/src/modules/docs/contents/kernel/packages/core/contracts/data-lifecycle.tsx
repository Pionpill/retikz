import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { dataLifecycleI18n } from './data-lifecycle.i18n';

/** Core 四种数据形态演进图的语言 */
export type DataLifecycleProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0] },
  { text: pair[1], font: { size: 12 }, fill: 'gray' },
];

/** 展示 InputXxx -> IRXxx -> CanonicalXxx -> CompiledXxx 的演进链路 */
const DataLifecycle: FC<DataLifecycleProps> = props => {
  const { lang = 'zh' } = props;
  const t = dataLifecycleI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="data-lifecycle"
        kind="grid"
        gap={{ row: 20, column: 56 }}
        placements={[['input', 'ir', 'canonical', 'compiled']]}
      >
        <FlowEntities
          items={[
            { id: 'input', role: 'state', text: lines(t.input), kind: LogicFigureEntityKind.Secondary },
            { id: 'ir', role: 'resource', text: lines(t.ir), kind: LogicFigureEntityKind.ImportantData },
            { id: 'canonical', role: 'state', text: lines(t.canonical), kind: LogicFigureEntityKind.ImportantData },
            { id: 'compiled', role: 'activity', text: lines(t.compiled), kind: LogicFigureEntityKind.Important },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'input', target: 'ir', label: t.normalize },
          { source: 'ir', target: 'canonical', label: t.resolve },
          { source: 'canonical', target: 'compiled', label: t.compile },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default DataLifecycle;
