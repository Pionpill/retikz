import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { executionLookupI18n } from './execution-lookup.i18n';

/** 名称与坐标示意图的显示语言 */
export type ExecutionLookupProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示局部几何投影与同名绑定的压栈遮蔽及弹栈恢复 */
const ExecutionLookup: FC<ExecutionLookupProps> = props => {
  const { lang = 'zh' } = props;
  const t = executionLookupI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="execution-lookup" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[
            { id: 'local', role: 'activity', text: lines(t.local) },
            { id: 'global', role: 'activity', text: lines(t.global) },
          ]}
        />

        <FlowGroup
          id="frame-group"
          caption={{
            side: 'top',
            title: { text: t.frameGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="frame-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'inner', role: 'activity', text: lines(t.inner), kind: LogicFigureEntityKind.Important },
                { id: 'path', role: 'activity', text: lines(t.path), kind: LogicFigureEntityKind.Important },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[{ id: 'outer', role: 'activity', text: lines(t.outer), kind: LogicFigureEntityKind.Secondary }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'local', target: 'global' },
          { source: 'global', target: 'frame-group' },
          { source: 'inner', target: 'path' },
          { source: 'frame-group', target: 'outer' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ExecutionLookup;
