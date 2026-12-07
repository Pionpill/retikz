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

import { compositeMemoFlowI18n } from './composite-memo-flow.i18n';

/** memo 跨轮继承流程图的显示语言 */
export type CompositeMemoFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示复合组件 memo 跨轮继承资格校验、只读传入、候选暂存与提交后晋升的流程 */
const CompositeMemoFlow: FC<CompositeMemoFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeMemoFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-memo-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="memo-check-col"
          kind="linear"
          direction="down"
          gap={28}
          align="center"
          excludeFromBounds={['reset']}
        >
          <FlowEntities
            items={[{ id: 'check', role: 'activity', text: lines(t.check), kind: LogicFigureEntityKind.Important }]}
          />
          <FlowEntities
            items={[{ id: 'reset', role: 'activity', text: lines(t.reset), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'pass', role: 'activity', text: lines(t.pass) },
            { id: 'stage', role: 'activity', text: lines(t.stage) },
            { id: 'promote', role: 'activity', text: lines(t.promote), kind: LogicFigureEntityKind.Important },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'check', target: 'pass' },
          { source: 'pass', target: 'stage' },
          { source: 'stage', target: 'promote' },
          {
            source: 'check',
            target: 'reset',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.resetLabel, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeMemoFlow;
