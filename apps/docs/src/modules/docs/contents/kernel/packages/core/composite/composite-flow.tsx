import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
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

import { compositeFlowI18n } from './composite-flow.i18n';

/** Composite 三态数据结构转换、注册表与双向协作上下文图的语言 */
export type CompositeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 IRComposite → CompositeResolution → CompositeEvaluationResult 横向主链与上下游依赖 */
const CompositeFlow: FC<CompositeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[{ id: 'ir', role: 'activity', text: lines(t.ir), kind: LogicFigureEntityKind.Important }]}
        />
        <FlowLayout
          id="resolve-column"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['registry']}
        >
          <FlowEntities
            items={[
              { id: 'registry', role: 'activity', text: lines(t.registry), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
          <FlowGroup
            id="resolve-group"
            caption={{
              side: 'top',
              title: { text: t.groupCaption, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="resolve-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'bind', role: 'activity', text: lines(t.bind) },
                  { id: 'resolve', role: 'activity', text: lines(t.resolve) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>
        <FlowEntities
          items={[
            { id: 'resolution', role: 'activity', text: lines(t.resolution), kind: LogicFigureEntityKind.Important },
          ]}
        />
        <FlowLayout
          id="compile-column"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['ctx']}
        >
          <FlowEntities
            items={[
              { id: 'ctx', role: 'activity', text: lines(t.ctx), kind: LogicFigureEntityKind.Secondary },
              { id: 'compile', role: 'activity', text: lines(t.compile) },
            ]}
          />
        </FlowLayout>
        <FlowEntities
          items={[{ id: 'result', role: 'activity', text: lines(t.result), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'resolve-group' },
          {
            source: { id: 'registry', side: 'bottom' },
            target: { id: 'resolve-group', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'bind', target: 'resolve' },
          { source: 'resolve-group', target: 'resolution' },
          { source: 'resolution', target: 'compile' },
          {
            source: { id: 'ctx', side: 'bottom' },
            target: { id: 'compile', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'compile', target: 'result' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeFlow;
