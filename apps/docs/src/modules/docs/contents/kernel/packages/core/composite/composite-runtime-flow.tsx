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

import { compositeRuntimeFlowI18n } from './composite-runtime-flow.i18n';

/** Composite 运行时输入绑定与派生作用域流程图的语言 */
export type CompositeRuntimeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Composite 的运行时输入分离绑定、三种子图转交方式与 withScope 试算派生 */
const CompositeRuntimeFlow: FC<CompositeRuntimeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeRuntimeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-runtime-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities
          items={[
            { id: 'entry', role: 'activity', text: lines(t.entry) },
            { id: 'attach', role: 'activity', text: lines(t.attach) },
            { id: 'read', role: 'activity', text: lines(t.read), kind: LogicFigureEntityKind.Important },
          ]}
        />

        <FlowLayout
          id="forward-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['derived-scope']}
        >
          <FlowGroup
            id="forward-group"
            caption={{
              side: 'top',
              title: { text: t.forwardGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="forward-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'select', role: 'activity', text: lines(t.select) },
                  {
                    id: 'transfer',
                    role: 'activity',
                    text: lines(t.transfer),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'bind', role: 'activity', text: lines(t.bind) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'derived-scope',
                role: 'activity',
                text: lines(t.derivedScope),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'entry', target: 'attach' },
          { source: 'attach', target: 'read' },
          { source: 'read', target: 'forward-group' },
          {
            source: { id: 'derived-scope', side: 'top' },
            target: { id: 'forward-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'forward-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeRuntimeFlow;
