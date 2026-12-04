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

import { compositeFlowI18n } from './composite-flow.i18n';

/** Composite 双向协议与执行边界图的语言 */
export type CompositeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Core 的 Composite 绑定解析、回调双向契约与 Reconciler 执行边界 */
const CompositeFlow: FC<CompositeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeFlowI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="composite-flow"
        kind="grid"
        gap={{ row: 24, column: 22 }}
        placements={[
          ['bind', 'resolve', 'callback', 'runtime'],
          [null, null, 'ctx', null],
        ]}
      >
        <FlowEntities
          items={[
            { id: 'bind', role: 'activity', text: lines(t.bind) },
            { id: 'resolve', role: 'activity', text: lines(t.resolve) },
            { id: 'callback', role: 'activity', text: lines(t.callback), kind: LogicFigureEntityKind.Important },
            { id: 'runtime', role: 'activity', text: lines(t.runtime), kind: LogicFigureEntityKind.Secondary },
            { id: 'ctx', role: 'activity', text: lines(t.ctx), kind: LogicFigureEntityKind.Secondary },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'bind', target: 'resolve' },
          { source: 'resolve', target: 'callback' },
          { source: 'callback', target: 'runtime' },
          {
            source: 'runtime',
            target: 'ctx',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: 'ctx',
            target: 'callback',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeFlow;
