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

import { coordinateResolutionFlowI18n } from './coordinate-resolution-flow.i18n';

/** 坐标点解析与登记流程图的语言 */
export type CoordinateResolutionFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Coordinate 从位置输入、查表求值到登记零尺寸记录并供后续引用的过程 */
const CoordinateResolutionFlow: FC<CoordinateResolutionFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateResolutionFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="coordinate-stages" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'read', role: 'activity', text: lines(t.read) }]} />

        <FlowLayout
          id="resolve-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['namespace']}
        >
          <FlowEntities
            items={[
              { id: 'resolve', role: 'activity', text: lines(t.resolve) },
              { id: 'namespace', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.namespace) },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'register', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.register) },
            { id: 'consume', role: 'activity', text: lines(t.consume) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'read', target: 'resolve' },
          {
            source: 'namespace',
            target: 'resolve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'resolve', target: 'register' },
          { source: 'register', target: 'consume' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CoordinateResolutionFlow;
