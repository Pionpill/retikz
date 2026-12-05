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

import { scopeOutputFlowI18n } from './scope-output-flow.i18n';

/** Scope 双通道边界投影流程图的语言 */
export type ScopeOutputFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 projectScopeOutputBounds 区分装饰裁剪与逻辑布局占位的双通道投影 */
const ScopeOutputFlow: FC<ScopeOutputFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeOutputFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-output-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="channels-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['group-props']}
        >
          <FlowGroup
            id="channels-group"
            caption={{
              side: 'top',
              title: { text: t.channelsGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="channels-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'deco',
                    role: 'activity',
                    text: lines(t.deco),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'layout', role: 'activity', text: lines(t.layout) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'group-props',
                role: 'activity',
                text: lines(t.groupProps),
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
          { source: 'entry', target: 'channels-group' },
          {
            source: { id: 'group-props', side: 'top' },
            target: { id: 'channels-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'channels-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeOutputFlow;
