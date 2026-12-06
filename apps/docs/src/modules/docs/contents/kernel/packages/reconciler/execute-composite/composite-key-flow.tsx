import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { compositeKeyFlowI18n } from './composite-key-flow.i18n';

/** key 索引与作用流程图的显示语言 */
export type CompositeKeyFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示复合组件输出 key 的解析规则、两类结构索引以及对增量复用与 patches 寻址的支撑 */
const CompositeKeyFlow: FC<CompositeKeyFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeKeyFlowI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="composite-key-flow" kind="linear" direction="right" gap={22} align="center">
        <FlowEntities items={[{ id: 'assign', role: 'activity', text: lines(t.assign) }]} />

        <FlowGroup
          id="index-group"
          caption={{
            side: 'top',
            title: { text: t.indexGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="index-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                {
                  id: 'sibling-key',
                  role: 'activity',
                  text: lines(t.siblingKey),
                  kind: LogicFigureEntityKind.Important,
                },
                { id: 'scope-key', role: 'activity', text: lines(t.scopeKey), kind: LogicFigureEntityKind.Important },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowGroup
          id="consumer-group"
          caption={{
            side: 'top',
            title: { text: t.consumerGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="consumer-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'reuse', role: 'activity', text: lines(t.reuse) },
                { id: 'patch-addr', role: 'activity', text: lines(t.patchAddr) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'assign', target: 'index-group' },
          { source: 'index-group', target: 'consumer-group' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeKeyFlow;
