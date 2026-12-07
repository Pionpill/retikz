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

import { weaveQueueFlowI18n } from './weave-queue-flow.i18n';

/** Weave 调度与传播流程图的语言 */
export type WeaveQueueFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 WeaveTaskQueue 同步推进、读取点拉起、按粒度止停传播与根分块组装主链 */
const WeaveQueueFlow: FC<WeaveQueueFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveQueueFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="weave-queue-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="flush-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['require']}
        >
          <FlowEntities
            items={[
              { id: 'require', role: 'activity', text: lines(t.require), kind: LogicFigureEntityKind.Secondary },
              { id: 'flush', role: 'activity', text: lines(t.flush), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="notify-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['cutoff']}
        >
          <FlowEntities
            items={[
              { id: 'notify', role: 'activity', text: lines(t.notify), kind: LogicFigureEntityKind.Important },
              { id: 'cutoff', role: 'activity', text: lines(t.cutoff), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="assemble-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['deferred']}
        >
          <FlowEntities
            items={[
              { id: 'assemble', role: 'activity', text: lines(t.assemble) },
              { id: 'deferred', role: 'activity', text: lines(t.deferred), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'entry', target: 'flush' },
          {
            source: { id: 'flush', side: 'top' },
            target: { id: 'require', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'flush', target: 'notify' },
          {
            source: { id: 'notify', side: 'bottom' },
            target: { id: 'cutoff', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'notify', target: 'assemble' },
          {
            source: { id: 'assemble', side: 'bottom' },
            target: { id: 'deferred', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default WeaveQueueFlow;
