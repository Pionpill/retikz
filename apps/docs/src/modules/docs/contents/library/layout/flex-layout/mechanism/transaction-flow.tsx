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

import { transactionFlowI18n } from './transaction-flow.i18n';

/** 布局事务流程图的语言参数 */
export type TransactionFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示一次布局编译事务的主链以及未选候选被丢弃、不进入发布的边界 */
const TransactionFlow: FC<TransactionFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = transactionFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="transaction-flow" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'parse', role: 'activity', text: lines(t.parse) },
            { id: 'probe', role: 'activity', text: lines(t.probe) },
          ]}
        />

        <FlowLayout
          id="solve-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['unused']}
        >
          <FlowEntities
            items={[
              { id: 'solve', role: 'activity', text: lines(t.solve) },
              {
                id: 'unused',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.unused),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'replay',
              role: 'activity',
              kind: LogicFigureEntityKind.Important,
              text: lines(t.replay),
            },
            { id: 'publish', role: 'activity', text: lines(t.publish) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'parse', target: 'probe' },
          { source: 'probe', target: 'solve' },
          {
            source: 'solve',
            target: 'unused',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'solve', target: 'replay' },
          { source: 'replay', target: 'publish' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default TransactionFlow;
