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

import { resolutionOverviewI18n } from './resolution-overview.i18n';

/** 声明解析主链图的语言 */
export type ResolutionOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0] },
  { text: pair[1], font: { size: 12 }, fill: 'gray' },
];

/** 展示 IRXxx 与解析上下文汇入 resolve 产出 CanonicalXxx 的主链 */
const ResolutionOverview: FC<ResolutionOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = resolutionOverviewI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="resolution-overview"
        kind="grid"
        gap={{ row: 24, column: 24 }}
        placements={[
          ['source', 'merge', 'expand', 'canonical'],
          [null, 'context', null, null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'source', role: 'activity', text: lines(t.source) },
            { id: 'merge', role: 'activity', text: lines(t.merge), kind: LogicFigureEntityKind.Important },
            { id: 'expand', role: 'activity', text: lines(t.expand), kind: LogicFigureEntityKind.Important },
            { id: 'canonical', role: 'activity', text: lines(t.canonical) },
            { id: 'context', role: 'activity', text: lines(t.context), kind: LogicFigureEntityKind.Secondary },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'source', target: 'merge' },
          { source: 'merge', target: 'expand' },
          { source: 'expand', target: 'canonical' },
          {
            source: 'context',
            target: 'merge',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'context',
            target: 'expand',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ResolutionOverview;
