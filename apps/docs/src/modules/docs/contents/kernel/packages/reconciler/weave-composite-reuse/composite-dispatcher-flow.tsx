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

import { compositeDispatcherFlowI18n } from './composite-dispatcher-flow.i18n';

/** Composite 生成树分派复用流程图的语言 */
export type CompositeDispatcherFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 createCompositeElementDispatcher 基于 SlotCursor 的块/页级短路与单元素/试算槽复用 */
const CompositeDispatcherFlow: FC<CompositeDispatcherFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeDispatcherFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-dispatcher-flow" kind="linear" direction="right" gap={22} align="center">
        <FlowEntities
          items={[
            { id: 'locator', role: 'activity', text: lines(t.locator) },
            { id: 'cursor', role: 'activity', text: lines(t.cursor), kind: LogicFigureEntityKind.Important },
          ]}
        />

        <FlowLayout id="dispatch-targets" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowGroup
            id="block-group"
            caption={{
              side: 'top',
              title: { text: t.blockGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="block-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'page-block',
                    role: 'activity',
                    text: lines(t.pageBlock),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                  {
                    id: 'scope-block',
                    role: 'activity',
                    text: lines(t.scopeBlock),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowGroup
            id="fallback-group"
            caption={{
              side: 'top',
              title: { text: t.fallbackGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="fallback-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'leaf', role: 'activity', text: lines(t.leaf), kind: LogicFigureEntityKind.Important },
                  { id: 'probe', role: 'activity', text: lines(t.probe) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'locator', target: 'cursor' },
          {
            source: { id: 'cursor', side: 'top' },
            target: { id: 'block-group', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: { id: 'cursor', side: 'bottom' },
            target: { id: 'fallback-group', side: 'left' },
            routing: { kind: '|-' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeDispatcherFlow;
