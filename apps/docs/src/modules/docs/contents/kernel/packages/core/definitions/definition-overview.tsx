import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { definitionOverviewI18n } from './definition-overview.i18n';

/** 能力注册与消费主链图的语言 */
export type DefinitionOverviewProps = { lang?: Lang };

const lines = (parts: readonly [string, ...Array<string>]) => [
  { text: parts[0] },
  ...parts.slice(1).map(text => ({ text, font: { size: 12 }, fill: 'gray' })),
];

/** 展示内置与自定义定义汇入同一注册表并经绑定后受控消费 */
const DefinitionOverview: FC<DefinitionOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = definitionOverviewI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="definition-overview"
        kind="grid"
        gap={{ row: 20, column: 24 }}
        placements={[
          ['builtins', 'registry', 'resolve', 'consume'],
          ['custom', null, null, null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'builtins', role: 'activity', text: lines(t.builtins) },
            { id: 'custom', role: 'activity', text: lines(t.custom) },
            { id: 'registry', role: 'activity', text: lines(t.registry), kind: LogicFigureEntityKind.Important },
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'consume', role: 'activity', text: lines(t.consume) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'builtins', target: 'registry' },
          { source: 'custom', target: 'registry', routing: { kind: '-|' } },
          { source: 'registry', target: 'resolve' },
          { source: 'resolve', target: 'consume' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default DefinitionOverview;
