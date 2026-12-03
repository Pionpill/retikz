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

import { coreLayersI18n } from './core-layers.i18n';

/** Core 源码分层图的语言 */
export type CoreLayersProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0] },
  { text: pair[1], font: { size: 12 }, fill: 'gray' },
];

/** 展示 @retikz/core 内部七个核心层的单向依赖方向 */
const CoreLayers: FC<CoreLayersProps> = props => {
  const { lang = 'zh' } = props;
  const t = coreLayersI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      layout={{ direction: 'down' }}
      routing={{ kind: 'orthogonal' }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout
        id="core-layers"
        kind="grid"
        gap={{ row: 28, column: 28 }}
        placements={[
          ['error', 'shared', 'schemas'],
          ['contract', 'resolve', 'compile'],
          [null, 'providers', null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'error', role: 'resource', text: lines(t.error), kind: LogicFigureEntityKind.Secondary },
            { id: 'shared', role: 'resource', text: lines(t.shared), kind: LogicFigureEntityKind.Secondary },
            { id: 'schemas', role: 'resource', text: lines(t.schemas), kind: LogicFigureEntityKind.ImportantData },
            { id: 'contract', role: 'resource', text: lines(t.contract), kind: LogicFigureEntityKind.ImportantData },
            { id: 'providers', role: 'activity', text: lines(t.providers), kind: LogicFigureEntityKind.Important },
            { id: 'resolve', role: 'activity', text: lines(t.resolve), kind: LogicFigureEntityKind.Important },
            { id: 'compile', role: 'activity', text: lines(t.compile), kind: LogicFigureEntityKind.Important },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'error', target: 'shared' },
          { source: 'shared', target: 'schemas' },
          { source: 'schemas', target: 'contract' },
          { source: 'contract', target: 'resolve' },
          { source: 'resolve', target: 'compile' },
          { source: 'contract', target: 'providers', routing: { kind: '|-' } },
          {
            source: 'providers',
            target: 'resolve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'providers',
            target: 'compile',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CoreLayers;
