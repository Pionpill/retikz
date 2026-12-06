import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { runtimeStorageI18n } from './runtime-storage.i18n';

/** 运行环境图的显示语言 */
export type RuntimeStorageProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 区分本次执行读取的只读上下文与写入的三组隔离状态 */
const RuntimeStorage: FC<RuntimeStorageProps> = props => {
  const { lang = 'zh' } = props;
  const t = runtimeStorageI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="runtime-storage" kind="linear" direction="right" gap={24} align="center">
        <FlowGroup
          id="ctx-group"
          caption={{
            side: 'top',
            title: { text: t.ctxGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="ctx-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'shared', role: 'activity', text: lines(t.shared), kind: LogicFigureEntityKind.Secondary },
                { id: 'executionCtx', role: 'activity', text: lines(t.executionCtx) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[{ id: 'root', role: 'activity', text: lines(t.root), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowGroup
          id="state-group"
          caption={{
            side: 'top',
            title: { text: t.stateGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="state-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'execState', role: 'activity', text: lines(t.execState) },
                { id: 'workspace', role: 'activity', text: lines(t.workspace) },
                { id: 'composite', role: 'activity', text: lines(t.composite) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'ctx-group', target: 'root' },
          { source: 'root', target: 'state-group' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default RuntimeStorage;
