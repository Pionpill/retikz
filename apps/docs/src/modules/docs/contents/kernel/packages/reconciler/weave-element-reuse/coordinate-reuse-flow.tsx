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

import { coordinateReuseFlowI18n } from './coordinate-reuse-flow.i18n';

/** Coordinate 复用流程图的语言 */
export type CoordinateReuseFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 executeWeaveCoordinate 的 resolve 与 compile 两段短路判定及未命中重算主链 */
const CoordinateReuseFlow: FC<CoordinateReuseFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateReuseFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="coordinate-reuse-flow" kind="linear" direction="right" gap={48} align="center">
        <FlowEntities items={[{ id: 'input', role: 'activity', text: lines(t.input) }]} />

        <FlowLayout
          id="resolve-col"
          kind="linear"
          direction="down"
          gap={22}
          align="center"
          excludeFromBounds={['run-resolve']}
        >
          <FlowEntities
            items={[
              { id: 'run-resolve', role: 'activity', text: lines(t.runResolve) },
              {
                id: 'check-resolve',
                role: 'activity',
                text: lines(t.checkResolve),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="compile-col"
          kind="linear"
          direction="down"
          gap={22}
          align="center"
          excludeFromBounds={['full-reuse']}
        >
          <FlowEntities
            items={[
              {
                id: 'check-compile',
                role: 'activity',
                text: lines(t.checkCompile),
                kind: LogicFigureEntityKind.Important,
              },
              { id: 'full-reuse', role: 'activity', text: lines(t.fullReuse), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'run-compile', role: 'activity', text: lines(t.runCompile) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'input', target: 'check-resolve' },
          {
            source: { id: 'check-resolve', side: 'top' },
            target: { id: 'run-resolve', side: 'bottom' },
            label: { text: t.changed, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'run-resolve', side: 'right' },
            target: { id: 'check-compile', side: 'top' },
            routing: { kind: '-|' },
          },
          {
            source: 'check-resolve',
            target: 'check-compile',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.hit, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'check-compile', side: 'bottom' },
            target: { id: 'full-reuse', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.hit, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: 'check-compile',
            target: 'run-compile',
            label: { text: t.miss, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CoordinateReuseFlow;

