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

import { pathFlowI18n } from './path-flow.i18n';

/** Path 通用宿主与内置 stroke 编译流图的语言 */
export type PathFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 区分 Path 通用宿主边界与内置 stroke 阶段及 PreparedPathCompilation 切片 */
const PathFlow: FC<PathFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathFlowI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="path-flow"
        kind="grid"
        gap={{ row: 24, column: 22 }}
        placements={[
          ['resolve', 'bind', 'host', 'compiled'],
          [null, 'prepared', 'stroke', null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'bind', role: 'activity', text: lines(t.bind) },
            { id: 'host', role: 'activity', text: lines(t.host), kind: LogicFigureEntityKind.Important },
            { id: 'compiled', role: 'activity', text: lines(t.compiled) },
            { id: 'prepared', role: 'activity', text: lines(t.prepared), kind: LogicFigureEntityKind.Secondary },
            { id: 'stroke', role: 'activity', text: lines(t.stroke), kind: LogicFigureEntityKind.Algorithm },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'resolve', target: 'bind' },
          { source: 'bind', target: 'host' },
          {
            source: 'host',
            target: 'stroke',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'host', target: 'compiled' },
          { source: 'stroke', target: 'compiled', routing: { kind: '-|' } },
          {
            source: 'prepared',
            target: 'bind',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'prepared',
            target: 'stroke',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathFlow;
