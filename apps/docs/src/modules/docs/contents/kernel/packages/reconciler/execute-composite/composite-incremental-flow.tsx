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

import { compositeIncrementalFlowI18n } from './composite-incremental-flow.i18n';

/** 增量会话中复合状态与局部输出整体流程图的显示语言 */
export type CompositeIncrementalFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示增量会话中复合组件基线校验、memo/canPatch 注入、全量或补丁输出及提交晋升的整体流程 */
const CompositeIncrementalFlow: FC<CompositeIncrementalFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeIncrementalFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-incremental-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="inc-baseline-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['prev-slot']}
        >
          <FlowEntities items={[{ id: 'baseline', role: 'activity', text: lines(t.baseline) }]} />
          <FlowEntities
            items={[
              { id: 'prev-slot', role: 'activity', text: lines(t.prevSlot), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'callback', role: 'activity', text: lines(t.callback), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowGroup
          id="output-group"
          caption={{
            side: 'top',
            title: { text: t.outputGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="output-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'full-out', role: 'activity', text: lines(t.fullOut) },
                { id: 'patch-out', role: 'activity', text: lines(t.patchOut), kind: LogicFigureEntityKind.Important },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[{ id: 'commit', role: 'activity', text: lines(t.commit), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'baseline', target: 'callback' },
          { source: 'callback', target: 'output-group' },
          { source: 'output-group', target: 'commit' },
          {
            source: 'prev-slot',
            target: 'baseline',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeIncrementalFlow;
